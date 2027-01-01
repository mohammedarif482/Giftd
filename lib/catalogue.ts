// Loads the catalogue on the server. Only live stores and pieces: the database gives visitors nothing else.
import { createClient } from "@supabase/supabase-js";
import type { HomeHighlight, Piece, Store } from "./data";
import { samplePieces, sampleStores } from "./sample";
import { connected, supabaseKey, supabaseUrl } from "./supabase";

export const CATALOGUE = "catalogue"; // the cache tag, cleared by app/actions.ts when a maker or admin changes something

type StoreRow = { id: string; slug: string; name: string; maker: string; does: string; about: string; cover: string | null; cover_at: string | null; photo: string | null; owner: string | null };
type PieceRow = { slug: string; store_id: string; name: string; category: Piece["category"]; section: string; price: number; days: number; image: string; image_w: number | null; image_h: number | null; alt: string; about: string; gift: boolean; personalised: boolean; options: Piece["options"] };
type HighlightRow = { id: string; store_id: string; name: string };
type StoryRow = { id: string; store_id: string; highlight_id: string | null; photo: string; title: string; body: string; created_at: string; pieces: { slug: string } | null };
type HomeRow = { id: string; name: string; cover: string | null; home_slides: { tag: string; title: string; body: string; photo: string | null; piece_id: string | null; store_id: string | null; pieces: { slug: string } | null; stores: { slug: string } | null }[] };

export async function loadCatalogue(): Promise<{ stores: Store[]; pieces: Piece[]; home?: HomeHighlight[] }> {
  if (!connected) return { stores: sampleStores, pieces: samplePieces };
  const db = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { tags: [CATALOGUE], revalidate: 300 } }) },
  });
  const [s, p, h, t, g] = await Promise.all([
    db.from("stores").select("id, slug, name, maker, does, about, cover, cover_at, photo, owner").eq("status", "live").order("position").order("created_at"),
    db.from("pieces").select("slug, store_id, name, category, section, price, days, image, image_w, image_h, alt, about, gift, personalised, options").eq("status", "live").order("position").order("created_at", { ascending: false }),
    db.from("highlights").select("id, store_id, name").order("created_at"),
    db.from("stories").select("id, store_id, highlight_id, photo, title, body, created_at, pieces(slug)").order("created_at", { ascending: false }).limit(1000),
    db.from("home_highlights").select("id, name, cover, home_slides(tag, title, body, photo, piece_id, store_id, pieces(slug), stores(slug))").order("position").order("position", { referencedTable: "home_slides" }),
  ]);
  if (s.error || p.error) throw new Error(`Could not load the catalogue: ${(s.error ?? p.error)!.message}`);
  // The shop can do without stories, so trouble with them never takes it down
  const trouble = h.error ?? t.error ?? g.error;
  if (trouble) console.warn(`No stories or highlights: ${trouble.message}${trouble.code === "PGRST205" ? ". Run the newer files in supabase/migrations." : ""}`);
  const highlightRows = (h.data ?? []) as HighlightRow[], storyRows = ((t.data ?? []) as unknown as StoryRow[]).toReversed();
  const storeRows = s.data as StoreRow[], pieceRows = p.data as PieceRow[];
  const slugs = new Map(storeRows.map((r) => [r.id, r.slug]));
  const pieces = pieceRows.filter((r) => slugs.has(r.store_id)).map((r): Piece => ({
    slug: r.slug, name: r.name, store: slugs.get(r.store_id)!, category: r.category, section: r.section, price: r.price, days: r.days, image: r.image,
    size: r.image_w && r.image_h ? [r.image_w, r.image_h] : undefined, alt: r.alt || r.name, about: r.about, gift: r.gift, personalised: r.personalised, options: r.options,
  }));
  return {
    pieces,
    // A slide about a piece or store that is not live right now is left out until it is back
    home: ((g.data ?? []) as unknown as HomeRow[]).map((x) => ({
      id: x.id, name: x.name, cover: x.cover ?? undefined,
      slides: x.home_slides.filter((y) => (!y.piece_id || y.pieces) && (!y.store_id || y.stores)).map((y) => ({ tag: y.tag, title: y.title, text: y.body, image: y.photo ?? undefined, piece: y.pieces?.slug, store: y.stores?.slug })),
    })),
    stores: storeRows.map((r): Store => ({
      slug: r.slug, name: r.name, maker: r.maker, does: r.does, about: r.about, coverAt: r.cover_at ?? undefined, photo: r.photo ?? undefined, closed: !r.owner,
      // Until the maker adds a cover, one of their pieces stands in
      cover: r.cover ?? pieces.find((x) => x.store === r.slug)?.image ?? "woven",
      highlights: highlightRows.filter((x) => x.store_id === r.id).map(({ id, name }) => ({ id, name })),
      stories: storyRows.filter((x) => x.store_id === r.id).map((x) => ({ id: x.id, image: x.photo, title: x.title, text: x.body, piece: x.pieces?.slug, highlight: x.highlight_id ?? undefined, at: x.created_at })),
    })),
  };
}
