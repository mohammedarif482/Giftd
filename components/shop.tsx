"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { getPiece, priceOf, type Choice } from "@/lib/data";
import { Icon } from "./ui";

export type Line = { id: string; slug: string; choice: Choice; qty: number };
export type Message = { store: string; text: string; piece?: string; at: number };
export type Order = { id: string; lines: Line[]; total: number; name: string };
// A demo profile, kept in this browser. Real accounts need a sign-in and a server.
export type Profile = { name: string; email: string; tel: string; address: string; pin: string };
export type Prefs = { sort: string; autoplay: boolean; fill: boolean };
type State = { bag: Line[]; saved: string[]; messages: Message[]; orders: Order[]; profile: Profile | null; prefs: Prefs };

const empty: State = { bag: [], saved: [], messages: [], orders: [], profile: null, prefs: { sort: "featured", autoplay: true, fill: true } };
const KEY = "giftd-v1";
const lineId = (slug: string, choice: Choice) => slug + "|" + Object.entries(choice).map((e) => e.join("=")).join("|");

function useShopState() {
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);
  const [toast, show] = useState<{ text: string; error?: boolean } | null>(null);
  const setToast = useCallback((text: string, error = false) => show({ text, error }), []);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // Drop lines for pieces that no longer exist
      if (stored) setState({ ...empty, ...stored, prefs: { ...empty.prefs, ...stored.prefs }, bag: (stored.bag ?? []).filter((l: Line) => getPiece(l.slug)) });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }, [state, ready]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => show(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback((slug: string, choice: Choice, qty = 1) => {
    const id = lineId(slug, choice);
    setState((s) => ({
      ...s,
      bag: s.bag.some((l) => l.id === id)
        ? s.bag.map((l) => (l.id === id ? { ...l, qty: l.qty + qty } : l))
        : [...s.bag, { id, slug, choice, qty }],
    }));
    setToast(`${getPiece(slug)?.name} is in your bag`);
  }, []);
  const setQty = useCallback((id: string, qty: number) =>
    setState((s) => ({ ...s, bag: qty < 1 ? s.bag.filter((l) => l.id !== id) : s.bag.map((l) => (l.id === id ? { ...l, qty } : l)) })), []);
  const toggleSaved = useCallback((slug: string) =>
    setState((s) => ({ ...s, saved: s.saved.includes(slug) ? s.saved.filter((x) => x !== slug) : [...s.saved, slug] })), []);
  const send = useCallback((m: Omit<Message, "at">) => setState((s) => ({ ...s, messages: [...s.messages, { ...m, at: Date.now() }] })), []);
  const setProfile = useCallback((profile: Profile | null) => setState((s) => ({ ...s, profile })), []);
  const setPrefs = useCallback((changes: Partial<Prefs>) => setState((s) => ({ ...s, prefs: { ...s.prefs, ...changes } })), []);
  const total = useMemo(() => state.bag.reduce((n, l) => n + priceOf(getPiece(l.slug)!, l.choice) * l.qty, 0), [state.bag]);
  const count = useMemo(() => state.bag.reduce((n, l) => n + l.qty, 0), [state.bag]);
  const placeOrder = (name: string) => {
    const order: Order = { id: "G" + Date.now().toString(36).toUpperCase().slice(-6), lines: state.bag, total, name };
    setState((s) => ({ ...s, bag: [], orders: [order, ...s.orders] }));
    return order;
  };
  return { ...state, ready, toast, setToast, add, setQty, toggleSaved, send, setProfile, setPrefs, total, count, placeOrder };
}

const Ctx = createContext<ReturnType<typeof useShopState> | null>(null);
export function ShopProvider({ children }: { children: ReactNode }) {
  const shop = useShopState();
  return (
    <Ctx.Provider value={shop}>
      {children}
      <div className="toast" role="status" data-show={!!shop.toast} data-tone={shop.toast?.error ? "error" : "success"}>{shop.toast && <><Icon name={shop.toast.error ? "error" : "ok"} fill />{shop.toast.text}</>}</div>
    </Ctx.Provider>
  );
}

// Each component shows an empty shop until it has hydrated, so what is saved
// in the browser never disagrees with the HTML the server sent.
const never = () => () => {};
export function useShop() {
  const shop = useContext(Ctx)!;
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  return hydrated ? shop : { ...shop, ...empty, ready: false, total: 0, count: 0 };
}
