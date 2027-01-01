"use client";
import { useState, type FormEvent } from "react";
import { categories, img, type OptionGroup } from "@/lib/data";
import { upload } from "@/lib/photo";
import { db, explain } from "@/lib/supabase";
import type { PieceRow } from "@/lib/types";
import { useRefreshShop } from "@/lib/use-refresh-shop";
import { useAuth } from "./auth";
import { useAct } from "./shop";
import { Icon } from "./ui";

// Options as they are typed. "key" keeps a row's fields in place while rows above it are removed.
type Row = { key: number; name: string; add: string; swatch?: string };
type Group = { key: number; name: string; ask: boolean; rows: Row[] };
let keys = 0;
const newRow = (): Row => ({ key: ++keys, name: "", add: "" });
const toGroups = (options: OptionGroup[]): Group[] => options.map((o) => ({ key: ++keys, name: o.name, ask: !!o.ask, rows: o.choices.map((c) => ({ key: ++keys, name: c.name, add: c.add ? String(c.add) : "", swatch: c.swatch })) }));
function toOptions(groups: Group[]): OptionGroup[] {
  const options = groups.map((g) => ({
    name: g.name.trim(), ...(g.ask && { ask: true }),
    choices: g.rows.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim(), ...(Number(r.add) > 0 && { add: Number(r.add) }), ...(r.swatch && { swatch: r.swatch }) })),
  }));
  const twice = (names: string[]) => new Set(names).size < names.length;
  for (const o of options) {
    if (!o.choices.length) throw new Error(`Add at least one choice to ${o.name}.`);
    if (twice(o.choices.map((c) => c.name))) throw new Error(`Two choices in ${o.name} have the same name.`);
  }
  if (twice(options.map((o) => o.name))) throw new Error("Two options have the same name.");
  return options;
}

function Options({ groups, onChange }: { groups: Group[]; onChange: (g: Group[]) => void }) {
  const edit = (key: number, changes: Partial<Group>) => onChange(groups.map((g) => (g.key === key ? { ...g, ...changes } : g)));
  return (
    <fieldset className="options-edit">
      <legend>Options</legend>
      <p className="muted">Sizes, colours, frames. Leave this empty if there is nothing to choose.</p>
      {groups.map((g) => {
        const colours = g.rows.some((r) => r.swatch);
        const row = (key: number, changes: Partial<Row>) => edit(g.key, { rows: g.rows.map((r) => (r.key === key ? { ...r, ...changes } : r)) });
        return (
          <div className="panel" key={g.key}>
            <div className="option-head"><label>Option name<input required maxLength={40} placeholder="Size" value={g.name} onChange={(e) => edit(g.key, { name: e.target.value })} /></label><button type="button" className="btn line" onClick={() => onChange(groups.filter((x) => x.key !== g.key))}>Remove option</button></div>
            {g.rows.map((r, n) => (
              <div className="option-row" key={r.key}>
                {colours && <input type="color" aria-label={`Colour of choice ${n + 1}`} value={r.swatch ?? "#39725c"} onChange={(e) => row(r.key, { swatch: e.target.value })} />}
                <input required aria-label={`Choice ${n + 1}`} placeholder="Name" maxLength={60} value={r.name} onChange={(e) => row(r.key, { name: e.target.value })} />
                <input type="number" min={0} max={9999999} step={1} aria-label={`Extra rupees for choice ${n + 1}`} placeholder="Extra ₹" value={r.add} onChange={(e) => row(r.key, { add: e.target.value })} />
                <button type="button" className="round" aria-label={`Remove choice ${n + 1}`} disabled={g.rows.length === 1} onClick={() => edit(g.key, { rows: g.rows.filter((x) => x.key !== r.key) })}><Icon name="close" /></button>
              </div>
            ))}
            {g.rows.length < 30 && <button type="button" className="btn line" onClick={() => edit(g.key, { rows: [...g.rows, { ...newRow(), swatch: colours ? "#39725c" : undefined }] })}><Icon name="plus" />Add a choice</button>}
            <label className="check"><input type="checkbox" checked={colours} onChange={(e) => edit(g.key, { rows: g.rows.map((r) => ({ ...r, swatch: e.target.checked ? r.swatch ?? "#39725c" : undefined })) })} />Show these as colours</label>
            <label className="check"><input type="checkbox" checked={g.ask} onChange={(e) => edit(g.key, { ask: e.target.checked })} />Nothing picked at first, like for sizes</label>
          </div>
        );
      })}
      {groups.length < 6 && <button type="button" className="btn line" onClick={() => onChange([...groups, { key: ++keys, name: "", ask: false, rows: [newRow()] }])}><Icon name="plus" />Add an option</button>}
    </fieldset>
  );
}

/** Adds a piece to a store, or changes one */
export function PieceEditor({ piece, storeId, onDone }: { piece?: PieceRow; storeId: string; onDone: () => void }) {
  const { user } = useAuth();
  const refreshShop = useRefreshShop();
  const { busy, error, act } = useAct();
  const [personalised, setPersonalised] = useState(piece?.personalised ?? false);
  const [groups, setGroups] = useState(() => toGroups(piece?.options ?? []));
  const [photo, setPhoto] = useState(piece ? { path: piece.image, width: piece.image_w, height: piece.image_h } : null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    void act(async () => {
      if (!photo) throw new Error("Add a photo first.");
      const row = {
        name: read("name"), category: read("category"), section: read("section") || "Pieces", price: Number(read("price")), days: Number(read("days")), about: read("about"), alt: read("alt"),
        image: photo.path, image_w: photo.width, image_h: photo.height, gift: data.has("gift"), personalised, options: toOptions(groups),
      };
      const { error: e1 } = await (piece ? db().from("pieces").update(row).eq("id", piece.id) : db().from("pieces").insert({ ...row, store_id: storeId }));
      if (e1) throw e1.code === "23514" ? new Error("One of the fields is too long or out of range. Check them and try again.") : explain(e1);
      await refreshShop();
      onDone();
    }, piece ? "Changes saved" : "Piece added");
  };
  return (
    <form className="form editor" onSubmit={submit}>
      <h1 className="big">{piece ? piece.name : "Add a piece"}</h1>
      <fieldset className="kinds">
        <legend>How is it sold?</legend>
        <label><input type="radio" name="kind" checked={!personalised} onChange={() => setPersonalised(false)} /><span><b>Ready-made</b><small>A fixed price. Buyers add it to their bag.</small></span></label>
        <label><input type="radio" name="kind" checked={personalised} onChange={() => setPersonalised(true)} /><span><b>Personalised</b><small>A starting price. Buyers ask in chat and you send a quote.</small></span></label>
      </fieldset>
      <div className="photo-pick">
        {photo ? <img src={img(photo.path)} alt="" /> : <span><Icon name="photo" /></span>}
        <label className="btn line">{photo ? "Change photo" : "Add a photo"}<input type="file" accept="image/*" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void act(async () => setPhoto(await upload("photos", user!.id, file))); }} /></label>
      </div>
      <label>Name<input name="name" required minLength={2} maxLength={80} defaultValue={piece?.name} /></label>
      <div className="two">
        <label>{personalised ? "Starting price, ₹" : "Price, ₹"}<input name="price" type="number" required min={1} max={10000000} step={1} inputMode="numeric" defaultValue={piece?.price} /></label>
        <label>Days to make<input name="days" type="number" required min={1} max={365} step={1} inputMode="numeric" defaultValue={piece?.days} /></label>
        <label>Category<select name="category" required defaultValue={piece?.category ?? "home"}>{categories.filter((c) => c.id !== "personalised").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Shelf in the store<input name="section" maxLength={40} placeholder="Prints" defaultValue={piece?.section} /></label>
      </div>
      <label>Description<textarea name="about" required maxLength={1000} rows={4} defaultValue={piece?.about} /></label>
      <label>What the photo shows, for people who can’t see it<input name="alt" maxLength={200} defaultValue={piece?.alt} /></label>
      <label className="check"><input type="checkbox" name="gift" defaultChecked={piece?.gift} />Good as a gift</label>
      <Options groups={groups} onChange={setGroups} />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="btns"><button type="button" className="btn line" onClick={onDone}>Cancel</button><button className="btn solid go" disabled={busy}>{piece ? "Save changes" : "Add piece"}</button></div>
    </form>
  );
}
