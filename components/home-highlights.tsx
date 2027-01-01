"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { img } from "@/lib/data";
import { builtIn } from "@/lib/highlights";
import { upload } from "@/lib/photo";
import { db, explain, rows, save } from "@/lib/supabase";
import type { HomeHighlightRow, HomeSlideRow } from "@/lib/types";
import { useRefreshShop } from "@/lib/use-refresh-shop";
import { useRows } from "@/lib/use-rows";
import { useAuth } from "./auth";
import { useCatalogue } from "./catalogue";
import { Confirm, Dialog } from "./dialog";
import { useAct } from "./shop";
import { Icon } from "./ui";

type Target = { id: string; slug: string; name: string; photo: string | null };
type Data = { highlights: HomeHighlightRow[]; slides: HomeSlideRow[]; pieces: Target[]; stores: Target[] };
type Placed = { id: string; position: number };
const next = (list: Placed[]) => Math.max(-1, ...list.map((x) => x.position)) + 1;
const words = (e: FormEvent<HTMLFormElement>) => { const form = new FormData(e.currentTarget); return (key: string) => String(form.get(key) ?? "").trim(); };

function PhotoPick({ photo, busy, onFile, onClear, empty }: { photo: string | null; busy: boolean; onFile: (file: File) => void; onClear: () => void; empty: string }) {
  return (
    <div className="photo-pick story-pick">
      {photo ? <img src={img(photo)} alt="" /> : <span><Icon name="photo" /></span>}
      <div><div className="btns"><label className="btn line">{photo ? "Change photo" : "Add a photo"}<input type="file" accept="image/*" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onFile(file); }} /></label>{photo && <button type="button" className="btn line" onClick={onClear}>Take it off</button>}</div>{!photo && <p className="muted">{empty}</p>}</div>
    </div>
  );
}

function SlideForm({ slide, highlight, data, onSaved, onCancel }: { slide?: HomeSlideRow; highlight: HomeHighlightRow; data: Data; onSaved: () => Promise<void>; onCancel: () => void }) {
  const { user } = useAuth();
  const { busy, error, act } = useAct();
  const [photo, setPhoto] = useState(slide?.photo ?? null);
  const [link, setLink] = useState(slide?.piece_id ? `piece:${slide.piece_id}` : slide?.store_id ? `store:${slide.store_id}` : "");
  const [kind, id] = link.split(":");
  const target = (kind === "piece" ? data.pieces : data.stores).find((t) => t.id === id);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const read = words(e);
    void act(async () => {
      const where = read("highlight");
      const row = { tag: read("tag"), title: read("title"), body: read("body"), photo: photo ?? target?.photo ?? null, piece_id: kind === "piece" ? id : null, store_id: kind === "store" ? id : null, highlight_id: where };
      // A new slide, or one that moved to another highlight, goes last
      const last = { position: next(data.slides.filter((s) => s.highlight_id === where)) };
      await save(slide ? db().from("home_slides").update({ ...row, ...(where !== slide.highlight_id && last) }).eq("id", slide.id) : db().from("home_slides").insert({ ...row, ...last }));
      await onSaved();
    }, slide ? "Changes saved" : "Slide added");
  };
  return (
    <form className="form editor" onSubmit={submit}>
      <h1 className="big">{slide ? "Edit slide" : "Add a slide"}</h1>
      <label>Highlight<select name="highlight" defaultValue={highlight.id}>{data.highlights.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></label>
      <label>What its button opens<select value={link} onChange={(e) => setLink(e.target.value)}>
        <option value="">Nothing, no button</option>
        <optgroup label="Pieces">{data.pieces.map((p) => <option key={p.id} value={`piece:${p.id}`}>{p.name}</option>)}</optgroup>
        <optgroup label="Stores">{data.stores.map((s) => <option key={s.id} value={`store:${s.id}`}>{s.name}</option>)}</optgroup>
      </select></label>
      <PhotoPick photo={photo} busy={busy} onClear={() => setPhoto(null)} onFile={(file) => void act(async () => setPhoto((await upload("photos", user!.id, file)).path))} empty={target?.photo ? `Without one, the photo of ${target.name} is used.` : "Tall photos fill the screen best. Without one, a heart shows."} />
      <label>Small label<input name="tag" required maxLength={60} pattern=".*\S.*" placeholder="Offer" defaultValue={slide?.tag} /></label>
      <label>Heading<input name="title" required maxLength={80} pattern=".*\S.*" placeholder="10% off single panels" defaultValue={slide?.title} /></label>
      <label>A few words, if you like<textarea name="body" maxLength={300} rows={3} defaultValue={slide?.body} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="btns"><button type="button" className="btn line" onClick={onCancel}>Cancel</button><button className="btn solid go" disabled={busy}>{slide ? "Save changes" : "Add slide"}</button></div>
    </form>
  );
}

function HighlightDialog({ highlight, data, onSaved, onClose }: { highlight?: HomeHighlightRow; data: Data; onSaved: () => Promise<void>; onClose: () => void }) {
  const { user } = useAuth();
  const { busy, error, act } = useAct();
  const [cover, setCover] = useState(highlight?.cover ?? null);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const row = { name: words(e)("name"), cover };
    if (await act(async () => {
      await save(highlight ? db().from("home_highlights").update(row).eq("id", highlight.id) : db().from("home_highlights").insert({ ...row, position: next(data.highlights) }));
      await onSaved();
    }, highlight ? "Changes saved" : "Highlight added. Give it a slide next")) onClose();
  };
  return (
    <Dialog title={highlight ? "Edit highlight" : "Add a highlight"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>Name<input name="name" required maxLength={20} pattern=".*\S.*" placeholder="Diwali gifts" defaultValue={highlight?.name} /></label>
        <PhotoPick photo={cover} busy={busy} onClear={() => setCover(null)} onFile={(file) => void act(async () => setCover((await upload("photos", user!.id, file, 600)).path))} empty="Without one, the first slide’s photo is used." />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="btns"><button type="button" className="btn line grow" onClick={onClose}>Go back</button><button className="btn solid go grow" disabled={busy}>{highlight ? "Save" : "Add highlight"}</button></div>
      </form>
    </Dialog>
  );
}

/** The highlights on the home page. ?edit= opens a slide, ?add= adds one to that highlight. */
export function AdminHighlights() {
  const router = useRouter();
  const path = usePathname(), params = useSearchParams();
  const catalogue = useCatalogue();
  const refreshShop = useRefreshShop();
  const { busy, error: failed, act } = useAct();
  const [ask, setAsk] = useState<{ kind: "slide"; row: HomeSlideRow } | { kind: "remove" | "edit"; row: HomeHighlightRow } | { kind: "add" } | null>(null);
  const { data, error, reload } = useRows<Data>("home-highlights", async () => {
    const [highlights, slides, pieces, stores] = await Promise.all([
      rows<HomeHighlightRow[]>(db().from("home_highlights").select("*").order("position")),
      rows<HomeSlideRow[]>(db().from("home_slides").select("*").order("position")),
      rows<(Omit<Target, "photo"> & { image: string })[]>(db().from("pieces").select("id, slug, name, image").eq("status", "live").order("name").limit(1000)),
      rows<(Omit<Target, "photo"> & { cover: string | null })[]>(db().from("stores").select("id, slug, name, cover").eq("status", "live").order("name").limit(1000)),
    ]);
    return { highlights, slides, pieces: pieces.map((p) => ({ ...p, photo: p.image })), stores: stores.map((s) => ({ ...s, photo: s.cover })) };
  });
  const changed = async () => { await Promise.all([reload(), refreshShop()]); };
  const close = () => setAsk(null), back = () => router.push(path);

  const slide = data?.slides.find((s) => s.id === params.get("edit"));
  const into = data?.highlights.find((h) => h.id === (slide?.highlight_id ?? params.get("add")));
  if (data && into) return <SlideForm key={slide?.id ?? into.id} slide={slide} highlight={into} data={data} onSaved={async () => { await changed(); back(); }} onCancel={back} />;

  // Puts the built-in highlights in the database, so they can be changed
  const copy = () => act(async () => {
    const from = builtIn(catalogue).filter((h) => h.slides.length);
    const made = await rows<HomeHighlightRow[]>(db().from("home_highlights").insert(from.map((h, position) => ({ name: h.name, cover: h.cover ?? null, position }))).select("*"));
    const { error: e } = await db().from("home_slides").insert(from.flatMap((h, n) => h.slides.map((s, position) => {
      const [, type, slug] = (s.href ?? "").split("/");
      return {
        highlight_id: made.find((m) => m.position === n)!.id, tag: s.tag, title: s.title.slice(0, 80), body: s.text.slice(0, 300), photo: s.image ?? null, position,
        piece_id: (type === "pieces" && data!.pieces.find((p) => p.slug === slug)?.id) || null, store_id: (type === "stores" && data!.stores.find((x) => x.slug === slug)?.id) || null,
      };
    })));
    if (e) { await db().from("home_highlights").delete().in("id", made.map((m) => m.id)); throw explain(e); } // all of it or nothing
    await changed();
  }, "Ready to edit");
  const swap = (table: "home_highlights" | "home_slides", a: Placed, b: Placed) => act(async () => {
    await Promise.all([save(db().from(table).update({ position: b.position }).eq("id", a.id)), save(db().from(table).update({ position: a.position }).eq("id", b.id))]);
    await changed();
  });
  const Move = ({ table, list, at, name }: { table: "home_highlights" | "home_slides"; list: Placed[]; at: number; name: string }) => (
    <>
      <button type="button" className="round" aria-label={`Move ${name} up`} disabled={busy || !at} onClick={() => swap(table, list[at], list[at - 1])}><Icon name="up" /></button>
      <button type="button" className="round" aria-label={`Move ${name} down`} disabled={busy || at === list.length - 1} onClick={() => swap(table, list[at], list[at + 1])}><Icon name="down" /></button>
    </>
  );
  return (
    <>
      <div className="portal-head"><h1 className="big">Highlights</h1>{!!data?.highlights.length && <button type="button" className="btn solid go" onClick={() => setAsk({ kind: "add" })}><Icon name="plus" />Add a highlight</button>}</div>
      <p className="lead">The round pictures under the search on the home page. Makers’ own highlights are separate, and only show on their store pages.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <div className="wait" aria-busy="true" />}
      {data && !data.highlights.length && <div className="empty"><Icon name="photo" /><h2>The home page shows the built-in highlights</h2><p>Start from those and change what you like, or start with an empty one. What you make here replaces them.</p><div className="btns"><button type="button" className="btn solid go" disabled={busy} onClick={copy}>Edit the built-in ones</button><button type="button" className="btn line" onClick={() => setAsk({ kind: "add" })}>Start empty</button></div></div>}
      {data?.highlights.map((h, n) => {
        const own = data.slides.filter((s) => s.highlight_id === h.id);
        return (
          <section className="group" key={h.id}>
            <div className="group-head"><h2>{h.name}</h2><Move table="home_highlights" list={data.highlights} at={n} name={h.name} /><button type="button" className="btn line" onClick={() => setAsk({ kind: "edit", row: h })}>Edit</button><button type="button" className="btn line" onClick={() => setAsk({ kind: "remove", row: h })}>Delete</button></div>
            {own.length ? <ul className="list story-list">{own.map((s, i) => {
              const gone = (s.piece_id && !data.pieces.some((p) => p.id === s.piece_id)) || (s.store_id && !data.stores.some((x) => x.id === s.store_id));
              return (
                <li key={s.id} data-off={!!gone}>
                  {s.photo ? <img src={img(s.photo)} alt="" /> : <span className="no-photo"><Icon name="heart" fill /></span>}
                  <span className="list-main"><b>{s.title}</b><small>{gone ? "Hidden, because what it links to isn’t live" : s.tag}</small></span>
                  <span className="btns"><Move table="home_slides" list={own} at={i} name={s.title} /><Link className="btn line" href={`${path}?edit=${s.id}`}>Edit</Link><button type="button" className="btn line" onClick={() => setAsk({ kind: "slide", row: s })}>Delete</button></span>
                </li>
              );
            })}</ul> : <p className="muted">No slides yet, so it doesn’t show on the home page.</p>}
            <div className="btns"><Link className="btn line" href={`${path}?add=${h.id}`}><Icon name="plus" />Add a slide</Link></div>
          </section>
        );
      })}
      {(ask?.kind === "add" || ask?.kind === "edit") && <HighlightDialog highlight={ask.kind === "edit" ? ask.row : undefined} data={data!} onSaved={changed} onClose={close} />}
      {ask?.kind === "slide" && <Confirm title="Delete this slide?" text={`“${ask.row.title}” comes off the home page for good.`} yes="Delete" busy={busy} error={failed} onClose={close}
        onYes={async () => { if (await act(async () => { await save(db().from("home_slides").delete().eq("id", ask.row.id)); await changed(); }, "Slide deleted")) close(); }} />}
      {ask?.kind === "remove" && <Confirm title={`Delete ${ask.row.name}?`} text={data!.highlights.length > 1 ? "It comes off the home page with all its slides." : "This is the last one. Once it’s gone, the home page shows the built-in highlights again."} yes="Delete" busy={busy} error={failed} onClose={close}
        onYes={async () => { if (await act(async () => { await save(db().from("home_highlights").delete().eq("id", ask.row.id)); await changed(); }, "Highlight deleted")) close(); }} />}
    </>
  );
}
