"use client";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { call, connected, db, explain, rows } from "@/lib/supabase";
import { requestColumns, type Profile, type RequestRow, type StoreRow } from "@/lib/types";
import { useLive, useRows } from "@/lib/use-rows";
import { Icon } from "./ui";

type Account = { profile: Profile; store: StoreRow | null; admin: boolean };
type Details = Partial<Pick<Profile, "name" | "phone" | "address" | "pin">>;
type Auth = {
  ready: boolean; // false until it is known whether someone is signed in, and who
  user: User | null; profile: Profile | null; store: StoreRow | null; admin: boolean; error?: string;
  buying: RequestRow[]; selling: RequestRow[]; // conversations, latest first
  unread: { buying: number; selling: number };
  saveProfile: (details: Details) => Promise<void>; reload: () => Promise<void>; reloadChats: () => Promise<void>; signOut: () => Promise<void>;
};
const Ctx = createContext<Auth | null>(null);
// Until a component has hydrated it is told nothing is known yet, as the server was. Parts of a page hydrate late, when the
// answer may already be in, and their HTML would not match.
const never = () => () => {};
export function useAuth(): Auth {
  const auth = useContext(Ctx)!;
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  return hydrated ? auth : { ...auth, ready: false, user: null, profile: null, store: null, admin: false, buying: [], selling: [], unread: { buying: 0, selling: 0 } };
}

const isUnread = (r: RequestRow, side: "buyer" | "seller") => new Date(r.last_at) > new Date(side === "buyer" ? r.buyer_read_at : r.seller_read_at);
export const unreadFor = isUnread;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!connected) return setAsked(true);
    const { data } = db().auth.onAuthStateChange((_, session) => {
      // The same person signing in again, or a fresh token, should not reload everything
      setUser((u) => (u?.id === session?.user.id ? u : session?.user ?? null));
      setAsked(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const id = user?.id ?? "";

  const account = useRows<Account | null>(`account-${id}`, async () => {
    if (!id) return null;
    const [profile, stores, admin] = await Promise.all([
      rows<Profile>(db().from("profiles").select("*").eq("id", id).single()),
      rows<StoreRow[]>(db().from("stores").select("*").eq("owner", id)),
      call<boolean>("is_admin"),
    ]);
    return { profile, store: stores[0] ?? null, admin };
  });
  const storeId = account.data?.store?.id ?? "";
  // Asked for by name rather than leaning on the access rules, because an admin may read everyone's
  const chats = useRows<RequestRow[]>(`chats-${id}-${storeId}`, async () =>
    id ? rows<RequestRow[]>(db().from("requests").select(requestColumns).or(`buyer_id.eq.${id}${storeId ? `,store_id.eq.${storeId}` : ""}`).order("last_at", { ascending: false }).limit(200)) : []);
  useLive(id ? [{ table: "requests", filter: `buyer_id=eq.${id}` }, ...(storeId ? [{ table: "requests", filter: `store_id=eq.${storeId}` }] : [])] : [], chats.reload);

  const value = useMemo((): Auth => {
    const list = chats.data ?? [];
    const buying = list.filter((r) => r.buyer_id === id), selling = list.filter((r) => storeId && r.store_id === storeId);
    return {
      ready: asked && (!id || !!account.data || !!account.error), user, error: account.error,
      profile: account.data?.profile ?? null, store: account.data?.store ?? null, admin: account.data?.admin ?? false,
      buying, selling, unread: { buying: buying.filter((r) => isUnread(r, "buyer")).length, selling: selling.filter((r) => isUnread(r, "seller")).length },
      saveProfile: async (details) => {
        const { error } = await db().from("profiles").update(details).eq("id", id);
        if (error) throw error.code === "23514" ? new Error("One of those details doesn’t look right. Check them and try again.") : explain(error);
        await account.reload();
      },
      reload: account.reload, reloadChats: chats.reload,
      signOut: async () => { await db().auth.signOut({ scope: "local" }); },
    };
  }, [asked, user, id, storeId, account.data, account.error, account.reload, chats.data, chats.reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const signInPath = (next: string) => `/sign-in?next=${encodeURIComponent(next)}`;

/** Shows its children to someone signed in, and a way to sign in to anyone else */
export function Gate({ why, children }: { why: string; children: ReactNode }) {
  const { ready, user, profile, error, reload } = useAuth();
  const path = usePathname(), query = useSearchParams().toString();
  if (!ready) return <div className="wait" aria-busy="true" />;
  if (!user) return (
    <div className="empty"><Icon name="profile" /><h1 className="big">Sign in first</h1><p>{why}</p><Link href={signInPath(query ? `${path}?${query}` : path)} className="btn solid go">Sign in</Link></div>
  );
  if (!profile) return <div className="empty"><Icon name="error" /><h1 className="big">Your account didn’t load</h1><p>{error}</p><button type="button" className="btn solid go" onClick={reload}>Try again</button></div>;
  return children;
}
