"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { img } from "@/lib/data";
import { upload } from "@/lib/photo";
import { hoursLeft } from "@/lib/stories";
import { db, explain, rows } from "@/lib/supabase";
import { when, type HighlightRow, type StoreRow, type StoryRow } from "@/lib/types";
import { useRefreshShop } from "@/lib/use-refresh-shop";
import { useRows } from "@/lib/use-rows";
import { useAuth } from "./auth";
import { Confirm, Dialog } from "./dialog";
import { useAct } from "./shop";
import { Icon } from "./ui";

type PieceName = { id: string; name: string };
type Data = { stories: StoryRow[]; highlights: HighlightRow[]; pieces: PieceName[] };
const named = (e: { message: string; code?: string }) => (e.code === "23505" ? new Error("You already have a highlight with that name.") : explain(e));
const run = async (query: PromiseLike<{ error: { message: string; code?: string } | null }>) => { const { error } = await query; if (error) throw named(error); };

function StoryForm({ story, data, storeId, onSaved, onCancel }: { story?: StoryRow; data: Data; storeId: string; onSaved: () => Promise<void>; onCancel: () => void }) {
  const { user } = useAuth();
  const { busy, error, act } = useAct();
  const [photo, setPhoto] = useState(story?.photo);
  const [keep, setKeep] = useState(story?.highlight_id ?? "");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    void act(async () => {
      if (!photo) throw new Error("Add a photo first.");
      let highlight_id: string | null = keep || null, made: string | undefined;
      if (keep === "new") {
        const { data: row, error: e1 } = await db().from("highlights").insert({ store_id: storeId, name: read("highlight") }).select("id").single();
        if (e1) throw named(e1);
        highlight_id = made = row.id as string;
      }
      const row = { photo, title: read("title"), body: read("body"), piece_id: read("piece") || null, highlight_id };
      try { await run(story ? db().from("stories").update(row).eq("id", story.id) : db().from("stories").insert({ ...row, store_id: storeId })); }
      catch (e2) { if (made) await db().from("highlights").delete().eq("id", made); throw e2; } // no empty highlight left behind
      await onSaved();
    }, story ? "Changes saved" : "Your story is added");
  };
  return (
    <form className="form editor" onSubmit={submit}>
      <h1 className="big">{story ? "Edit story" : "Add a story"}</h1>
      <div className="photo-pick story-pick">
        {photo ? <img src={img(photo)} alt="" /> : <span><Icon name="photo" /></span>}
        <div><label className="btn line">{photo ? "Change photo" : "Add a photo"}<input type="file" accept="image/*" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void act(async () => setPhoto((await upload("photos", user!.id, file)).path)); }} /></label><p className="muted">Tall photos fill the screen best.</p></div>
      </div>
      <label>Heading<input name="title" required maxLength={60} pattern=".*\S.*" placeholder="Fresh from the kiln" defaultValue={story?.title} /></label>
      <label>A few words, if you like<textarea name="body" maxLength={200} rows={3} defaultValue={story?.body} /></label>
      <label>Link to a piece<select name="piece" defaultValue={story?.piece_id ?? ""}><option value="">No link</option>{data.pieces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>How long should it stay?<select value={keep} onChange={(e) => setKeep(e.target.value)}><option value="">24 hours</option>{data.highlights.map((h) => <option key={h.id} value={h.id}>Keep it in {h.name}</option>)}<option value="new">Keep it in a new highlight</option></select></label>
      {keep === "new" && <label>Name the highlight<input name="highlight" required maxLength={20} pattern=".*\S.*" placeholder="Behind the scenes" autoFocus /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="btns"><button type="button" className="btn line" onClick={onCancel}>Cancel</button><button className="btn solid go" disabled={busy}>{story ? "Save changes" : "Add story"}</button></div>
    </form>
  );
}

/** A store's stories and highlights. ?edit= opens one, or "new". */
export function StoryList({ store }: { store: StoreRow }) {
  const router = useRouter();
  const path = usePathname(), edit = useSearchParams().get("edit");
  const refreshShop = useRefreshShop();
  const { busy, error: failed, act } = useAct();
  const [ask, setAsk] = useState<{ kind: "story"; row: StoryRow } | { kind: "highlight" | "rename"; row: HighlightRow } | null>(null);
  const { data, error, reload } = useRows<Data>(`stories-${store.id}`, async () => {
    const [stories, highlights, pieces] = await Promise.all([
      rows<StoryRow[]>(db().from("stories").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(300)),
      rows<HighlightRow[]>(db().from("highlights").select("*").eq("store_id", store.id).order("created_at")),
      rows<PieceName[]>(db().from("pieces").select("id, name").eq("store_id", store.id).eq("status", "live").order("name")),
    ]);
    return { stories, highlights, pieces };
  });
  const changed = async () => { await Promise.all([reload(), refreshShop()]); };
  const back = () => router.push(path);
  const editing = data?.stories.find((s) => s.id === edit);
  if (data && (edit === "new" || editing)) return <StoryForm key={edit} story={editing} data={data} storeId={store.id} onSaved={async () => { await changed(); back(); }} onCancel={back} />;

  const now = Date.now(), fresh = (s: StoryRow) => hoursLeft(s.created_at, now) > 0;
  const left = (s: StoryRow) => { const h = hoursLeft(s.created_at, now); return h > 0 ? `On your story for ${h} more ${h === 1 ? "hour" : "hours"}` : `Added ${when(s.created_at)}`; };
  const loose = (data?.stories ?? []).filter((s) => !s.highlight_id);
  const list = (stories: StoryRow[]) => (
    <ul className="list story-list">{stories.map((s) => (
      <li key={s.id}>
        <img src={img(s.photo)} alt="" />
        <span className="list-main"><b>{s.title}</b><small>{left(s)}</small></span>
        <span className="btns"><Link className="btn line" href={`${path}?edit=${s.id}`}>{s.highlight_id || fresh(s) ? "Edit" : "Edit or keep"}</Link><button type="button" className="btn line" onClick={() => setAsk({ kind: "story", row: s })}>Delete</button></span>
      </li>
    ))}</ul>
  );
  const close = () => setAsk(null);
  const today = loose.filter(fresh), past = loose.filter((s) => !fresh(s));
  return (
    <>
      <div className="portal-head"><h1 className="big">Stories</h1>{data && <Link href={`${path}?edit=new`} className="btn solid go"><Icon name="plus" />Add a story</Link>}</div>
      <p className="lead">Buyers tap your photo to watch your story, and each one lasts 24 hours. Keep it in a highlight and it stays on your store page.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <div className="wait" aria-busy="true" />}
      {data && !data.stories.length && !data.highlights.length && <div className="empty"><Icon name="photo" /><h2>No stories yet</h2><p>Show something on your workbench, a finished piece or what’s coming next.</p></div>}
      {today.length > 0 && <section className="group"><h2>For 24 hours</h2>{list(today)}</section>}
      {data?.highlights.map((h) => {
        const own = data.stories.filter((s) => s.highlight_id === h.id).reverse(); // the order they play in
        return (
          <section className="group" key={h.id}>
            <div className="group-head"><h2>{h.name} <small>Highlight</small></h2><button type="button" className="btn line" onClick={() => setAsk({ kind: "rename", row: h })}>Rename</button><button type="button" className="btn line" onClick={() => setAsk({ kind: "highlight", row: h })}>Remove</button></div>
            {own.length ? list(own) : <p className="muted">Nothing in it, so buyers don’t see it. Edit a story to keep it here.</p>}
          </section>
        );
      })}
      {past.length > 0 && <section className="group"><h2>Past stories <small>Only you see these</small></h2>{list(past)}</section>}
      {ask?.kind === "story" && <Confirm title="Delete this story?" text={`“${ask.row.title}” comes off your store for good.`} yes="Delete" busy={busy} error={failed} onClose={close}
        onYes={async () => { if (await act(async () => { await run(db().from("stories").delete().eq("id", ask.row.id)); await changed(); }, "Story deleted")) close(); }} />}
      {ask?.kind === "highlight" && <Confirm title={`Remove ${ask.row.name}?`} text="The highlight comes off your store page. Its stories move to your past stories, so you can keep them somewhere else." yes="Remove" busy={busy} error={failed} onClose={close}
        onYes={async () => { if (await act(async () => { await run(db().from("highlights").delete().eq("id", ask.row.id)); await changed(); }, "Highlight removed")) close(); }} />}
      {ask?.kind === "rename" && <Dialog title="Rename highlight" onClose={close}>
        <form className="form" onSubmit={async (e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get("name")).trim(); if (await act(async () => { await run(db().from("highlights").update({ name }).eq("id", ask.row.id)); await changed(); }, "Highlight renamed")) close(); }}>
          <label>Name<input name="name" required maxLength={20} pattern=".*\S.*" defaultValue={ask.row.name} /></label>
          {failed && <p className="error" role="alert">{failed}</p>}
          <div className="btns"><button type="button" className="btn line grow" onClick={close}>Go back</button><button className="btn solid go grow" disabled={busy}>Save name</button></div>
        </form>
      </Dialog>}
    </>
  );
}
