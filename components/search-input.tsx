"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { categories, img, priceLead, rupees } from "@/lib/data";
import { occasions } from "@/lib/explore";
import { marked, parse } from "@/lib/search";
import { useCatalogue } from "./catalogue";
import { StoryPhoto } from "./story-photo";
import { CraftIcon, Icon } from "./ui";

// Every idea here should return results from findPieces.
const ideas = ["wedding sneakers", "a family portrait", "woven panels", "pressed flowers"];

/** While the field is empty and unused, ideas slide past after "Search for", each in the next logo colour. */
function Ideas() {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTurn((n) => n + 1), 2800);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="q-idea" aria-hidden="true">Search for <span>
      {turn > 0 && <b key={turn - 1} data-ink={(turn - 1) % 3} className="gone">{ideas[(turn - 1) % ideas.length]}</b>}
      <b key={turn} data-ink={turn % 3} className={turn ? "come" : undefined}>{ideas[turn % ideas.length]}</b>
    </span></span>
  );
}

// The last few searches, kept in this browser only
const KEY = "giftd-searches";
const recall = (): string[] => { try { const r = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(r) ? r.filter((x) => typeof x === "string").slice(0, 4) : []; } catch { return []; } };
const remember = (q: string) => { const s = q.trim(); if (s) try { localStorage.setItem(KEY, JSON.stringify([s, ...recall().filter((x) => x.toLowerCase() !== s.toLowerCase())].slice(0, 4))); } catch {} };

// href: goes there. words: searches for them.
type Option = { key: string; body: ReactNode } & ({ href: string } | { words: string });
// row: small options side by side on one line that scrolls sideways
type Group = { name: string; options: Option[]; row?: boolean };

/** The search field in the header and the hero, with suggestions under the form around it: stores, pieces, and crafts or occasions. */
export function SearchInput({ value, onChange, onSearch, category = "" }: { value: string; onChange: (text: string) => void; onSearch: (text: string) => void; category?: string }) {
  const catalogue = useCatalogue();
  const path = usePathname();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  // Typing always comes first. The list catches up right after.
  const typed = useDeferredValue(value).trim();

  const { groups, none } = useMemo((): { groups: Group[]; none: boolean } => {
    if (!open) return { groups: [], none: false };
    const store = (s: (typeof catalogue.stores)[number], words: string[]): Option => ({ key: `store-${s.slug}`, href: `/stores/${s.slug}`, body: <><StoryPhoto store={s} still /><span className="sug-text"><span><Bold text={s.name} words={words} /></span><small><Bold text={s.maker} words={words} /> · {s.does}</small></span></> });
    const word = (w: string, icon: "search" | "recent"): Option => ({ key: `${icon}-${w}`, words: w, body: <><Icon name={icon} /><span className="sug-text">{w}</span></> });
    const tries: Group = { name: "Try searching for", options: ideas.filter((w) => !recent.includes(w)).map((w) => word(w, "search")) };
    if (!typed) return { none: false, groups: [{ name: "Recent searches", options: recent.map((w) => word(w, "recent")) }, tries, { name: "Makers", options: catalogue.stores.slice(0, 3).map((s) => store(s, [])) }].filter((g) => g.options.length) };

    const { pieces, stores, storeFirst, words } = catalogue.search(typed);
    const inCraft = pieces.filter((p) => !category || (category === "personalised" ? p.personalised : p.category === category));
    const starts = (name: string) => words.length > 0 && words.every((w) => w.length > 1 && parse(name).words.some((n) => n.startsWith(w)));
    const all: Group[] = [
      { name: "Products", options: inCraft.slice(0, storeFirst ? 4 : 5).map((p) => ({ key: `piece-${p.slug}`, href: `/pieces/${p.slug}`, body: <><img src={img(p.image)} alt="" /><span className="sug-text"><span><Bold text={p.name} words={words} /></span><small>{catalogue.getStore(p.store)!.name}</small></span><small className="sug-price">{priceLead(p)}<b>{rupees(p.price)}</b></small></> })) },
    ];
    all.splice(storeFirst ? 0 : 1, 0, { name: "Makers", options: stores.slice(0, 3).map((s) => store(s, words)) });
    // Crafts and occasions go between the two: first those named by what was typed, then those most of the found products belong to
    const topics = [
      ...categories.map((c) => ({ ...c, icon: c.id, href: `/?category=${c.id}#shelves`, n: inCraft.filter((p) => (c.id === "personalised" ? p.personalised : p.category === c.id)).length, any: true })),
      ...occasions.map((o) => ({ id: o.id, name: o.name, icon: "gift" as const, href: `/explore?occasion=${o.id}`, n: inCraft.filter((p) => o.pieces.includes(p.slug)).length, any: o.pieces.some(catalogue.getPiece) })),
    ].map((t) => ({ ...t, named: t.any && starts(t.name) })).filter((t) => t.named || t.n).sort((a, b) => Number(b.named) - Number(a.named) || b.n - a.n);
    all.splice(1, 0, { name: "Categories", row: true, options: topics.map((t) => ({ key: `topic-${t.id}`, href: t.href, body: <><CraftIcon name={t.icon} /><span><Bold text={t.name} words={words} /></span></> })) });
    const some = all.filter((g) => g.options.length);
    return some.length ? { none: false, groups: [...some, { name: "", options: [{ key: "all", words: typed, body: <><Icon name="search" /><span className="sug-text">See all results for “{typed}”</span></> }] }] } : { none: true, groups: [tries] };
  }, [open, typed, category, catalogue, recent]);
  const options = groups.flatMap((g) => g.options);
  const active = at < options.length ? at : -1;
  // Where the sideways row starts and ends among the options
  const rowAt = groups.findIndex((g) => g.row), rowFrom = groups.slice(0, Math.max(rowAt, 0)).flatMap((g) => g.options).length, rowTo = rowAt < 0 ? rowFrom : rowFrom + groups[rowAt].options.length;
  const inRow = active >= rowFrom && active < rowTo;

  const show = () => { if (!open) { setRecent(recall()); setAt(-1); setOpen(true); setTimeout(() => catalogue.search("a")); /* gets the index ready before the first letter */ } };
  const close = () => { setOpen(false); setAt(-1); };
  useEffect(close, [path]);
  // Pressing Enter or the Search button goes through the form
  useEffect(() => {
    const form = input.current!.form;
    const sent = () => { remember(input.current!.value); close(); input.current!.blur(); };
    form?.addEventListener("submit", sent);
    return () => form?.removeEventListener("submit", sent);
  }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!input.current!.form!.contains(e.target as Node)) close(); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open]);

  const pick = (o: Option) => {
    close();
    input.current!.blur();
    if ("words" in o) { remember(o.words); onChange(o.words); onSearch(o.words); } else { remember(value); onChange(""); }
  };
  const move = (to: number) => { setAt(to); document.getElementById(`${id}-${to}`)?.scrollIntoView({ block: "nearest", inline: "nearest" }); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape" && open) { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      // Up and down pass the sideways row in one step. One step past either end is the field itself.
      const down = e.key === "ArrowDown", from = !inRow ? active : down ? rowTo - 1 : rowFrom;
      const n = options.length + 1, next = ((from + 1 + (down ? 1 : -1) + n) % n) - 1;
      move(next >= rowFrom && next < rowTo ? rowFrom : next);
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && open && inRow) {
      e.preventDefault();
      move(Math.min(rowTo - 1, Math.max(rowFrom, active + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Enter" && open && active >= 0) { e.preventDefault(); document.getElementById(`${id}-${active}`)?.click(); }
  };

  let n = -1;
  return (
    <>
      <span className="q-field">
        <input ref={input} type="text" role="combobox" aria-label="Search products and makers" placeholder="Search products and makers" value={value} enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
          aria-autocomplete="list" aria-expanded={open && options.length > 0} aria-controls={id} aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => { onChange(e.target.value); show(); setAt(-1); }} onFocus={show} onClick={show} onKeyDown={onKeyDown} />
        <Ideas />
      </span>
      {open && (
        <div className="sug" onPointerDown={(e) => { if (e.pointerType === "mouse") e.preventDefault(); /* keeps the field focused */ }}>
          {none && <p role="status">No products or makers match “{typed}”.</p>}
          <div role="listbox" id={id} aria-label="Suggestions">
            {groups.map((g) => (
              <div role="group" aria-label={g.name || "All results"} key={g.name}>
                {g.name && <span className="sug-name" aria-hidden="true">{g.name}</span>}
                <div role="presentation" className={g.row ? "sug-line" : undefined} key={g.row ? typed : undefined /* a new search starts the row from its beginning */}>{g.options.map((o) => {
                  const i = ++n, common = { id: `${id}-${i}`, role: "option", "aria-selected": i === active, tabIndex: -1, className: g.row ? "sug-chip" : "sug-row", onPointerMove: () => { if (i !== active) setAt(i); } };
                  return "href" in o
                    ? <Link key={o.key} href={o.href} prefetch={false} {...common} onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) pick(o); }}>{o.body}</Link>
                    : <button key={o.key} type="button" {...common} onClick={() => pick(o)}>{o.body}</button>;
                })}</div>
              </div>
            ))}
          </div>
          {!typed && recent.length > 0 && <button type="button" className="sug-clear" onClick={() => { try { localStorage.removeItem(KEY); } catch {} setRecent([]); setAt(-1); input.current!.focus(); }}>Clear recent searches</button>}
        </div>
      )}
    </>
  );
}

const Bold = ({ text, words }: { text: string; words: string[] }) => <>{marked(text, words).map((p, i) => (p.on ? <b key={i}>{p.text}</b> : p.text))}</>;
