// What a store and a piece are, and how to look them up. The catalogue itself comes from the database (lib/catalogue.ts)
// or, until that is connected, from lib/sample.ts. Components read it with useCatalogue().
import { occasions } from "./explore";
import { makeIndex, parse } from "./search";
import { supabaseUrl } from "./supabase";

export type CategoryId = "wear" | "home" | "portraits" | "jewellery";

// What a shopper can browse by. Personalised cuts across the crafts: a piece keeps its own category and can be in it too.
export type ShelfId = CategoryId | "personalised";

export type OptionGroup = {
  name: string;
  ask?: boolean; // never preselected: the buyer has to pick (sizes)
  choices: { name: string; add?: number; swatch?: string }[];
};

export type Piece = {
  slug: string;
  name: string;
  store: string;
  category: CategoryId;
  section: string; // the maker's own shelf, used on the store page
  price: number; // rupees. For a personalised piece this is where the price starts
  days: number; // typical making time
  image: string; // a file name in public/img without .jpg, or the path of an upload
  size?: [number, number]; // the photo's width and height
  alt: string;
  about: string;
  gift?: boolean;
  personalised?: boolean; // made to the buyer's wishes, so it is agreed, priced and ordered in chat. Everything else goes in the bag
  options: OptionGroup[];
};

// cover and photo are file names or uploads, like a piece's image. Cover: 2400 x 600, kept clear at the lower left where the photo sits.
// Photo: 600 x 600, face in the middle. Without a photo the maker's initials show. coverAt picks which part of a tall cover shows, 0% is its top.
// closed: the store is on show, but no maker's account is linked to it yet, so nobody would get an order.
export type Store = { slug: string; name: string; maker: string; does: string; about: string; cover: string; coverAt?: string; photo?: string; closed?: boolean; highlights?: { id: string; name: string }[]; stories?: Story[] };
// A maker's own story, oldest first. It shows for 24 hours after "at", and for good in the highlight it is kept in.
export type Story = { id: string; image: string; title: string; text: string; piece?: string; highlight?: string; at: string };

// One of Giftd's own highlights on the home page, as an admin wrote it
export type HomeHighlight = { id: string; name: string; cover?: string; slides: { tag: string; title: string; text: string; image?: string; piece?: string; store?: string }[] };

export const categories: { id: ShelfId; name: string }[] = [
  { id: "wear", name: "Wear" },
  { id: "home", name: "Home" },
  { id: "portraits", name: "Portraits" },
  { id: "jewellery", name: "Jewellery" },
  { id: "personalised", name: "Personalised" },
];

const base = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";
export const img = (name: string) => (name.includes("/") ? `${supabaseUrl}/storage/v1/object/public/photos/${name}` : `${base}/img/${name}.jpg`);
// Natural photo sizes, so the grid can keep each photo's own shape and hold its space while it loads.
const sizes: Record<string, [number, number]> = {
  couple: [736, 920], pendants: [752, 564], "planter-rose": [230, 330], planters: [564, 564], "portrait-family": [330, 340], "portrait-friends": [350, 270],
  portraits: [736, 736], print: [300, 380], shirt: [736, 981], shoes: [564, 640], wall: [564, 1002], "woven-detail": [230, 290], woven: [554, 553],
};
export const imgSize = (p: Piece) => { const [width, height] = p.size ?? sizes[p.image] ?? [4, 5]; return { width, height }; };
export const wordmark = `${base}/img/wordmark.png`;
export const art = (name: string) => `${base}/img/art/${name}.webp`;
export const grain = (name: string) => `${base}/img/grain/${name}.png`;
export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

export type Query = { q?: string; category?: string; gift?: boolean; sort?: string };

export type Catalogue = ReturnType<typeof makeCatalogue>;
export function makeCatalogue(stores: Store[], all: Piece[], home: HomeHighlight[] = []) {
  const storeBy = new Map(stores.map((s) => [s.slug, s]));
  const pieces = all.filter((p) => storeBy.has(p.store));
  const pieceBy = new Map(pieces.map((p) => [p.slug, p]));
  const getPiece = (slug: string) => pieceBy.get(slug);
  const getStore = (slug: string) => storeBy.get(slug);
  const storePieces = (slug: string) => pieces.filter((p) => p.store === slug);

  // Built the first time someone searches. The number is how much a match there counts.
  let index: { pieces: ReturnType<typeof makeIndex<Piece>>; stores: ReturnType<typeof makeIndex<Store>> } | undefined;
  const makeIndexes = () => ({
    pieces: makeIndex(pieces, (p) => {
      const s = getStore(p.store)!;
      return [[p.name, 10], [s.name, 7], [s.maker, 7], [p.section, 6], [categories.find((c) => c.id === p.category)!.name, 5], [p.personalised ? "personalised" : "", 4], [p.gift ? "gift" : "", 4],
        [occasions.filter((o) => o.pieces.includes(p.slug)).map((o) => o.name).join(" "), 4], [p.options.flatMap((o) => o.choices.map((c) => c.name)).join(" "), 2], [p.alt, 2], [p.about, 2]];
    }),
    stores: makeIndex(stores, (s) => {
      const own = storePieces(s.slug);
      return [[s.name, 10], [s.maker, 10], [s.does, 6], [own.map((p) => `${p.category} ${p.section}`).join(" "), 4], [own.map((p) => p.name).join(" "), 3], [s.about, 2]];
    }),
  });
  let last: { q: string; found: { pieces: Piece[]; stores: Store[]; storeFirst: boolean; words: string[] } } | undefined;
  /** Pieces and stores for what was typed, best first. storeFirst: it reads more like a store's name than a piece's. */
  function search(q: string) {
    if (last?.q === q) return last.found; // the suggestions and the results page often ask for the same
    const { words, max } = parse(q);
    const { pieces: byPiece, stores: byStore } = (index ??= makeIndexes());
    let p = byPiece(words), s = byStore(words);
    // Then words split in two by mistake (neck lace), then whatever matches the most of them
    if (!p.length && !s.length && words.length > 1) { const one = [words.join("")]; p = byPiece(one); s = byStore(one); }
    if (!p.length && !s.length && words.length > 1) { p = byPiece(words, true); s = byStore(words, true); }
    const found = (words.length ? p.map((x) => x.item) : pieces).filter((x) => x.price <= max);
    const named = s.map((x) => x.item).filter((x) => max === Infinity || storePieces(x.slug).some((y) => y.price <= max));
    const result = {
      pieces: found,
      stores: [...new Set([...named, ...found.map((x) => getStore(x.store)!)])], // the ones that match themselves, then whoever makes the pieces
      storeFirst: !!s.length && s[0].score > (p[0]?.score ?? 0),
      words,
    };
    last = { q, found: result };
    return result;
  }
  function findPieces({ q = "", category, gift, sort }: Query): Piece[] {
    const found = (q.trim() ? search(q).pieces : pieces).filter((p) => (!category || (category === "personalised" ? p.personalised : p.category === category)) && (!gift || p.gift));
    if (sort === "low") return found.sort((a, b) => a.price - b.price);
    if (sort === "high") return found.sort((a, b) => b.price - a.price);
    if (sort === "fast") return found.sort((a, b) => a.days - b.days);
    return found;
  }
  return {
    pieces, stores, home, getPiece, getStore, findPieces, search, storePieces,
    // Each maker keeps the same logo colour everywhere: 0 mustard, 1 green, 2 red
    tone: (slug: string) => Math.max(0, stores.findIndex((s) => s.slug === slug)) % 3,
  };
}

export type Choice = Record<string, string>;
export const defaultChoice = (p: Piece): Choice => Object.fromEntries(p.options.filter((o) => !o.ask).map((o) => [o.name, o.choices[0].name]));
export const missing = (p: Piece, choice: Choice) => p.options.find((o) => !choice[o.name])?.name.toLowerCase();
export const priceOf = (p: Piece, choice: Choice) =>
  p.options.reduce((sum, o) => sum + (o.choices.find((c) => c.name === choice[o.name])?.add ?? 0), p.price);
// What to put in front of a price: a personalised piece only has a place to start, and options can add to the others
export const priceLead = (p: Piece) => (p.personalised ? "Starting from " : p.options.some((o) => o.choices.some((c) => c.add)) ? "from " : "");
