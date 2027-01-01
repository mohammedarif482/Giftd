"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Choice, Piece, Store } from "@/lib/data";
import { call } from "@/lib/supabase";
import { signInPath, useAuth } from "./auth";
import { useAct } from "./shop";

/** Starts a conversation with a maker. What was typed is kept for someone who has to sign in first. */
export function RequestForm({ store, piece, choice = {} }: { store: Store; piece?: Piece; choice?: Choice }) {
  const { user, profile, saveProfile, reloadChats } = useAuth();
  const router = useRouter();
  const { busy, error, act } = useAct();
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const draft = `giftd-draft-${store.slug}-${piece?.slug ?? ""}`;
  useEffect(() => { try { setText(sessionStorage.getItem(draft) ?? ""); } catch {} }, [draft]);
  const first = store.maker.split(" ")[0];
  const unnamed = !!profile && !profile.name.trim();

  if (store.closed) return <p className="muted">{store.name} isn’t taking requests yet.</p>;
  const submit = () => {
    if (!user) {
      try { sessionStorage.setItem(draft, text); } catch {}
      return router.push(signInPath(location.pathname + location.search));
    }
    void act(async () => {
      if (unnamed) await saveProfile({ name: name.trim() });
      const id = await call<string>("start_request", { p_store: store.slug, p_piece: piece?.slug ?? null, p_choice: choice, p_body: text });
      try { sessionStorage.removeItem(draft); } catch {}
      await reloadChats();
      router.push(`/messages?request=${id}`);
    });
  };
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {unnamed && <label>Your name<input required maxLength={80} autoComplete="name" pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <label>{piece ? "How would you like it?" : "What do you have in mind?"}<textarea required rows={4} maxLength={2000} placeholder="Who it’s for, names or words to add, colours, and the date you need it" value={text} onChange={(e) => setText(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn solid wide" disabled={busy || !text.trim()}>{user ? "Send request" : "Sign in and send request"}</button>
      <p className="muted">{first} will talk it over with you and send a quote. You only order once you accept it, and you can add photos in the chat.</p>
    </form>
  );
}
