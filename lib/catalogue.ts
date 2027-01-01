// Loads the catalogue on the server. Only live stores and pieces: the database gives visitors nothing else.
import { createClient } from "@supabase/supabase-js";
import type { Piece, Store } from "./data";
import { samplePieces, sampleStores } from "./sample";
import { connected, supabaseKey, supabaseUrl } from "./supabase";

export const CATALOGUE = "catalogue"; // the cache tag, cleared by app/actions.ts when a maker or admin changes something

type StoreRow = { id: string; slug: string; name: string; maker: string; does: string; about: string; cover: string | null; cover_at: string | null; photo: string | null; owner: string | null };
type PieceRow = { slug: string; store_id: string; name: string; category: Piece["category"]; section: string; price: number; days: number; image: string; image_w: number | null; image_h: number | null; alt: string; about: string; gift: boolean; personalised: boolean; options: Piece["options"] };

export async function loadCatalogue(): Promise<{ stores: Store[]; pieces: Piece[] }> {
  if (!connected) return { stores: sampleStores, pieces: samplePieces };
  const db = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { tags: [CATALOGUE], revalidate: 300 } }) },
  });
  const [s, p] = await Promise.all([
    db.from("stores").select("id, slug, name, maker, does, about, cover, cover_at, photo, owner").eq("status", "live").order("position").order("created_at"),
    db.from("pieces").select("slug, store_id, name, category, section, price, days, image, image_w, image_h, alt, about, gift, personalised, options").eq("status", "live").order("position").order("created_at", { ascending: false }),
  ]);
  if (s.error || p.error) throw new Error(`Could not load the catalogue: ${(s.error ?? p.error)!.message}`);
  const storeRows = s.data as StoreRow[], pieceRows = p.data as PieceRow[];
  const slugs = new Map(storeRows.map((r) => [r.id, r.slug]));
  const pieces = pieceRows.filter((r) => slugs.has(r.store_id)).map((r): Piece => ({
    slug: r.slug, name: r.name, store: slugs.get(r.store_id)!, category: r.category, section: r.section, price: r.price, days: r.days, image: r.image,
    size: r.image_w && r.image_h ? [r.image_w, r.image_h] : undefined, alt: r.alt || r.name, about: r.about, gift: r.gift, personalised: r.personalised, options: r.options,
  }));
  return {
    pieces,
    stores: storeRows.map((r): Store => ({
      slug: r.slug, name: r.name, maker: r.maker, does: r.does, about: r.about, coverAt: r.cover_at ?? undefined, photo: r.photo ?? undefined, closed: !r.owner,
      // Until the maker adds a cover, one of their pieces stands in
      cover: r.cover ?? pieces.find((x) => x.store === r.slug)?.image ?? "woven",
    })),
  };
}
