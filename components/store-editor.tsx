"use client";
import { useState, type FormEvent } from "react";
import { img } from "@/lib/data";
import { upload } from "@/lib/photo";
import { call, db, explain } from "@/lib/supabase";
import type { StoreRow } from "@/lib/types";
import { useRefreshShop } from "@/lib/use-refresh-shop";
import { useAuth } from "./auth";
import { useAct } from "./shop";
import { MakerPhoto } from "./ui";

const read = (form: HTMLFormElement) => { const d = new FormData(form); return (key: string) => String(d.get(key) ?? "").trim(); };
const Words = ({ store }: { store?: StoreRow | null }) => (
  <>
    <label>Store name<input name="name" required minLength={2} maxLength={60} defaultValue={store?.name} /></label>
    <label>Maker’s name<input name="maker" required minLength={2} maxLength={60} defaultValue={store?.maker} /></label>
    <label>What you make, in a few words<input name="does" required minLength={2} maxLength={80} placeholder="Portraits and frames" defaultValue={store?.does} /></label>
    <label>About your work<textarea name="about" required maxLength={1000} rows={5} defaultValue={store?.about} /></label>
  </>
);

/** For someone without a store, or whose application was turned down */
export function ApplyForm() {
  const { store, reload } = useAuth();
  const { busy, error, act } = useAct();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const get = read(e.currentTarget);
    void act(async () => { await call("apply_store", { p_name: get("name"), p_maker: get("maker"), p_does: get("does"), p_about: get("about") }); await reload(); }, "Your application is in");
  };
  return (
    <div className="apply">
      <h1 className="big">{store ? "Apply again" : "Open a store on Giftd"}</h1>
      <p className="lead">{store ? "Your last application wasn’t approved. Change what you need to and send it again." : "Tell us about your work. We read every application, and your store goes live once it’s approved."}</p>
      {store?.review_note && <p className="notice"><b>From Giftd:</b> {store.review_note}</p>}
      <form className="form panel" onSubmit={submit}>
        <Words store={store} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn solid go" disabled={busy}>Send application</button>
      </form>
    </div>
  );
}

export function StoreEditor() {
  const { store, user, reload } = useAuth();
  const refreshShop = useRefreshShop();
  const { busy, error, act } = useAct();
  const [cover, setCover] = useState(store!.cover), [photo, setPhoto] = useState(store!.photo);
  const pick = (longest: number, set: (path: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void act(async () => set((await upload("photos", user!.id, file, longest)).path));
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const get = read(e.currentTarget);
    void act(async () => {
      const { error: e1 } = await db().from("stores").update({ name: get("name"), maker: get("maker"), does: get("does"), about: get("about"), cover, photo, ...(cover !== store!.cover && { cover_at: null }) }).eq("id", store!.id);
      if (e1) throw explain(e1);
      await Promise.all([reload(), refreshShop()]);
    }, "Your store is saved");
  };
  return (
    <form className="form editor" onSubmit={submit}>
      <h1 className="big">Your store</h1>
      <div className="cover-pick">{cover && <img src={img(cover)} alt="" />}<label className="btn line">{cover ? "Change cover" : "Add a cover"}<input type="file" accept="image/*" disabled={busy} onChange={pick(2400, setCover)} /></label></div>
      <p className="muted">A wide photo works best, about 2400 by 600.</p>
      <div className="photo-pick"><MakerPhoto store={{ slug: store!.slug, maker: store!.maker, photo: photo ?? undefined }} className="large" /><label className="btn line">{photo ? "Change your photo" : "Add your photo"}<input type="file" accept="image/*" disabled={busy} onChange={pick(600, setPhoto)} /></label></div>
      <Words store={store} />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="btns"><button className="btn solid go" disabled={busy}>Save store</button></div>
    </form>
  );
}
