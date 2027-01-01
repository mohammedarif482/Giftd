"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { img, rupees } from "@/lib/data";
import { db, explain, rows } from "@/lib/supabase";
import type { PieceRow } from "@/lib/types";
import { useRefreshShop } from "@/lib/use-refresh-shop";
import { useRows } from "@/lib/use-rows";
import { PieceEditor } from "./piece-editor";
import { useAct } from "./shop";
import { Icon } from "./ui";

type Row = PieceRow & { stores: { name: string } | null };

/** The pieces of one store, or for an admin everyone's. ?edit= opens one, or "new". */
export function PieceList({ storeId }: { storeId?: string }) {
  const router = useRouter();
  const path = usePathname(), edit = useSearchParams().get("edit");
  const refreshShop = useRefreshShop();
  const { busy, act } = useAct();
  const [q, setQ] = useState("");
  const { data, error, reload } = useRows<Row[]>(`pieces-${storeId ?? "all"}`, () => {
    const all = db().from("pieces").select("*, stores(name)").order("created_at", { ascending: false }).order("position").limit(1000);
    return rows<Row[]>(storeId ? all.eq("store_id", storeId) : all);
  });
  const editing = data?.find((p) => p.id === edit);
  if (edit === "new" && storeId) return <PieceEditor storeId={storeId} onDone={() => { void reload(); router.push(path); }} />;
  if (editing) return <PieceEditor key={editing.id} piece={editing} storeId={editing.store_id} onDone={() => { void reload(); router.push(path); }} />;
  const toggle = (p: Row) => act(async () => {
    const { error: e } = await db().from("pieces").update({ status: p.status === "live" ? "hidden" : "live" }).eq("id", p.id);
    if (e) throw explain(e);
    await Promise.all([reload(), refreshShop()]);
  }, p.status === "live" ? `${p.name} is hidden from the shop` : `${p.name} is in the shop`);
  const found = (data ?? []).filter((p) => `${p.name} ${p.stores?.name}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div className="portal-head"><h1 className="big">Pieces</h1>{storeId && <Link href={`${path}?edit=new`} className="btn solid go"><Icon name="plus" />Add a piece</Link>}</div>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <div className="wait" aria-busy="true" />}
      {data && data.length === 0 && <div className="empty"><Icon name="gift" /><h2>No pieces yet</h2><p>{storeId ? "Add your first one to fill your store." : "They show here once makers add them."}</p></div>}
      {data && data.length > 0 && <>
        <label className="search small"><Icon name="search" /><input type="text" aria-label="Search pieces" placeholder="Search pieces" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <ul className="list">
          {found.map((p) => (
            <li key={p.id} data-off={p.status === "hidden"}>
              <img src={img(p.image)} alt="" />
              <span className="list-main"><b>{p.name}</b><small>{!storeId && `${p.stores?.name}, `}{p.personalised ? "Personalised, from " : "Ready-made, "}{rupees(p.price)}</small></span>
              {p.status === "hidden" && <span className="status">Hidden</span>}
              <span className="btns"><button type="button" className="btn line" disabled={busy} onClick={() => toggle(p)}>{p.status === "live" ? "Hide" : "Show"}</button><Link className="btn line" href={`${path}?edit=${p.id}`}>Edit</Link></span>
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="muted">No pieces match “{q}”.</p>}
      </>}
    </>
  );
}
