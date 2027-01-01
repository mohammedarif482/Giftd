"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { missing, priceOf, type Choice } from "@/lib/data";
import { useCatalogue } from "./catalogue";
import { Icon } from "./ui";

export type Line = { id: string; slug: string; choice: Choice; qty: number };
export type Prefs = { sort: string; autoplay: boolean; fill: boolean };
// The bag, saved pieces, watched stories and preferences stay in this browser, so they work without signing in. Orders, conversations and
// profiles are in the database.
type State = { bag: Line[]; saved: string[]; seen: string[]; prefs: Prefs };

const empty: State = { bag: [], saved: [], seen: [], prefs: { sort: "featured", autoplay: true, fill: true } };
const KEY = "giftd-v1";
const lineId = (slug: string, choice: Choice) => slug + "|" + Object.entries(choice).map((e) => e.join("=")).join("|");

function useShopState() {
  const { getPiece } = useCatalogue();
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);
  const [toast, show] = useState<{ text: string; error?: boolean } | null>(null);
  const setToast = useCallback((text: string, error = false) => show({ text, error }), []);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (stored) setState({ bag: stored.bag ?? [], saved: stored.saved ?? [], seen: stored.seen ?? [], prefs: { ...empty.prefs, ...stored.prefs } });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }, [state, ready]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => show(null), toast.error ? 5000 : 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Leaves out what can't be bought from the bag any more: gone, now made to order, or with an option that changed
  const bag = useMemo(() => state.bag.filter((l) => { const p = getPiece(l.slug); return p && !p.personalised && !missing(p, l.choice) && p.options.every((o) => o.choices.some((c) => c.name === l.choice[o.name])); }), [state.bag, getPiece]);

  const add = useCallback((slug: string, choice: Choice, qty = 1) => {
    const id = lineId(slug, choice);
    setState((s) => ({
      ...s,
      bag: s.bag.some((l) => l.id === id)
        ? s.bag.map((l) => (l.id === id ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
        : [...s.bag, { id, slug, choice, qty }],
    }));
    setToast(`${getPiece(slug)?.name} is in your bag`);
  }, [getPiece, setToast]);
  const setQty = useCallback((id: string, qty: number) =>
    setState((s) => ({ ...s, bag: qty < 1 ? s.bag.filter((l) => l.id !== id) : s.bag.map((l) => (l.id === id ? { ...l, qty: Math.min(99, qty) } : l)) })), []);
  const toggleSaved = useCallback((slug: string) =>
    setState((s) => ({ ...s, saved: s.saved.includes(slug) ? s.saved.filter((x) => x !== slug) : [...s.saved, slug] })), []);
  // Stories are gone from the ring after a day, so only the latest ones are worth remembering
  const see = useCallback((story: string) =>
    setState((s) => (s.seen.includes(story) ? s : { ...s, seen: [...s.seen, story].slice(-1000) })), []);
  const clearBag = useCallback(() => setState((s) => ({ ...s, bag: [] })), []);
  const setPrefs = useCallback((changes: Partial<Prefs>) => setState((s) => ({ ...s, prefs: { ...s.prefs, ...changes } })), []);
  const total = useMemo(() => bag.reduce((n, l) => n + priceOf(getPiece(l.slug)!, l.choice) * l.qty, 0), [bag, getPiece]);
  const count = useMemo(() => bag.reduce((n, l) => n + l.qty, 0), [bag]);
  return { ...state, bag, ready, toast, setToast, add, setQty, clearBag, toggleSaved, see, setPrefs, total, count };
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

/** For buttons that talk to the database: one at a time, with what went wrong in a toast and in "error" */
export function useAct() {
  const { setToast } = useShop();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (work: () => Promise<unknown>, done?: string) => {
    if (busy) return false;
    setBusy(true);
    setError("");
    try { await work(); if (done) setToast(done); return true; }
    catch (e) { setError((e as Error).message); setToast((e as Error).message, true); return false; }
    finally { setBusy(false); }
  };
  return { busy, error, act };
}
