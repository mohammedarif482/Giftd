"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { categories } from "@/lib/data";
import { Slider } from "./slider";
import { useShop } from "./shop";
import { CraftIcon, Icon } from "./ui";

export const sorts = [{ id: "featured", name: "Featured" }, { id: "low", name: "Price, low to high" }, { id: "high", name: "Price, high to low" }, { id: "fast", name: "Quickest to make" }];

// What the market shows lives in the address, so the tabs and the hero's picker always agree.
export function useMarket() {
  const params = useSearchParams();
  const router = useRouter();
  const { prefs } = useShop();
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    const s = next.toString();
    router.push(s ? `/?${s}` : "/", { scroll: false });
  };
  return { q: params.get("q") ?? "", category: params.get("category") ?? "", gift: params.get("gift") === "1", sort: params.get("sort") ?? prefs.sort, view: params.get("view") ?? "", set };
}

const crafts = [{ id: "all", name: "All" } as const, ...categories];

// One sloping side of a folder tab. The chosen tab's side flares out to meet the line that runs across the page.
const Side = ({ on }: { on: boolean }) => {
  const edge = on ? "M0 45.5C8 45.5 10.500 41 13 33L18 14C20.500 5 23.500 .5 32 .5" : "M12 46L18 14C20 5 23.500 .5 32 .5";
  return <svg className="side-edge" viewBox="0 0 32 46" aria-hidden="true"><path d={`${edge}V46H${on ? 0 : 12}Z`} className="fill" /><path d={edge} className="edge" /></svg>;
};

// One row for the whole market page. It scrolls up with the page and sticks under the header.
export function CategoryTabs() {
  const { category, set } = useMarket();
  const box = useRef<HTMLDivElement>(null);
  // On narrow screens, slides the row so the chosen category comes first, just after the back arrow
  useEffect(() => {
    const on = box.current!.querySelector<HTMLElement>("[aria-pressed=true]")!, row = on.parentElement!;
    row.scrollTo({ left: on.offsetLeft - 44 });
  }, [category]);
  const pick = (id: string) => {
    set({ category: id });
    // Stuck means the shopper is part way down, so show the new results from their start
    const shelves = document.getElementById("shelves")!;
    if (shelves.getBoundingClientRect().top < parseFloat(getComputedStyle(shelves).scrollMarginTop)) shelves.scrollIntoView();
  };
  return (
    <div className="folders" ref={box}>
      <Slider as="div" whole className="wrap folder-row" role="group" aria-label="Category">
        {crafts.map((c) => {
          const id = c.id === "all" ? "" : c.id, on = category === id;
          return <button type="button" className="folder" key={c.id} aria-pressed={on} onClick={() => pick(id)}><Side on={on} /><span><CraftIcon name={c.id} />{c.name}</span><Side on={on} /></button>;
        })}
      </Slider>
    </div>
  );
}

export function SortPick() {
  const { sort, set } = useMarket();
  return (
    <label className="sort pick">
      <select aria-label="Sort" value={sort} onChange={(e) => set({ sort: e.target.value })}>
        {sorts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <Icon name="down" />
    </label>
  );
}

export type View = "all" | "products" | "makers";
/** All, Products or Makers. The first of them is the one shown when nothing is chosen, so picking it gives "". */
export function ViewTabs({ tabs, show, onPick }: { tabs: { id: View; n: number }[]; show: View; onPick: (view: string) => void }) {
  const names = { all: "All", products: "Products", makers: "Makers" };
  return (
    <div className="seg" role="group" aria-label="Show">
      {tabs.map((t) => <button type="button" key={t.id} aria-pressed={show === t.id} onClick={() => onPick(t.id === tabs[0].id ? "" : t.id)}>{names[t.id]} <small>{t.n}</small></button>)}
    </div>
  );
}
