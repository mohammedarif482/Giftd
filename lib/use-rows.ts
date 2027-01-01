"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "./supabase";

/** Reruns "reload" when a row in one of these tables changes, and when the person comes back to the tab in case something was missed. */
export function useLive(tables: { table: string; filter?: string }[], reload: () => void) {
  const latest = useRef(reload);
  latest.current = reload;
  const key = JSON.stringify(tables);
  useEffect(() => {
    const list = JSON.parse(key) as typeof tables;
    if (!list.length) return;
    let wait = 0;
    const soon = () => { clearTimeout(wait); wait = window.setTimeout(() => latest.current(), 120); };
    const channel = db().channel(`live-${crypto.randomUUID()}`);
    list.forEach((t) => channel.on("postgres_changes", { event: "*", schema: "public", ...t }, soon));
    // Also on joining, for whatever happened between the first load and now
    channel.subscribe((status) => { if (status === "SUBSCRIBED") soon(); });
    const back = () => { if (!document.hidden) soon(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(wait); document.removeEventListener("visibilitychange", back); void db().removeChannel(channel); };
  }, [key]);
}

/** Loads something, again whenever "key" changes. Keeps the last result on screen while it reloads. */
export function useRows<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: "" });
  const latest = useRef(load);
  latest.current = load;
  const turn = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const data = await latest.current();
      if (mine === turn.current) setState({ key, data });
    } catch (e) {
      if (mine === turn.current) setState((s) => ({ key, data: s.key === key ? s.data : undefined, error: (e as Error).message }));
    }
  }, [key]);
  useEffect(() => { void reload(); return () => { turn.current++; }; }, [reload]);
  const now = state.key === key ? state : undefined;
  return { data: now?.data, error: now?.error, reload };
}
