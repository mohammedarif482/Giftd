// A maker's own stories and highlights, for their store page. They write them in the partner portal.
// The ones on the home page are Giftd's, see lib/highlights.ts.
import type { Catalogue, Store, Story } from "./data";
import { seePiece, type Highlight, type Slide } from "./highlights";

const DAY = 86_400_000;
export const hoursLeft = (at: string, now: number) => Math.ceil((Date.parse(at) + DAY - now) / 3_600_000);
const ago = (at: string, now: number) => { const h = Math.floor((now - Date.parse(at)) / 3_600_000); return h < 1 ? "Just now" : h === 1 ? "1 hour ago" : `${h} hours ago`; };

/** "now" is null until the page is running in the browser, because the server's copy of the page can be older than a story */
export function storeStories(store: Store, { getPiece }: Catalogue, now: number | null): { story?: Highlight; kept: Highlight[] } {
  const all = store.stories ?? [];
  const slide = (s: Story, tag: string): Slide => {
    const p = s.piece ? getPiece(s.piece) : undefined;
    return { story: s.id, tag, title: s.title, text: s.text, image: s.image, ...(p && { href: `/pieces/${p.slug}`, action: seePiece(p) }) };
  };
  const fresh = now === null ? [] : all.filter((s) => hoursLeft(s.at, now) > 0);
  return {
    story: fresh.length ? { id: "story", name: store.name, slides: fresh.map((s) => slide(s, ago(s.at, now!))) } : undefined,
    kept: (store.highlights ?? []).map((h) => { const own = all.filter((s) => s.highlight === h.id); return { id: h.id, name: h.name, cover: own[0]?.image, slides: own.map((s) => slide(s, store.name)) }; }).filter((h) => h.slides.length),
  };
}
