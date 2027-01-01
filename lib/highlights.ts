// The highlights under the hero search. Admins edit them under Highlights in the admin portal. The ones written here show until they do.
// Each highlight opens as a story, one slide at a time, and a slide can link to a piece or a store.
import { priceLead, rupees, type Catalogue, type Piece } from "./data";

// "story" is set on a maker's own story, so the browser can remember that it was watched
export type Slide = { story?: string; tag: string; title: string; text: string; image?: string; href?: string; action?: string };
export type Highlight = { id: string; name: string; cover?: string; slides: Slide[] };

// Store addresses, in order. Used by the Featured artisans section and the Artist spotlight on the home page, and by the highlight of the same name.
// Ones that are not live are skipped. If none are, the first live stores stand in.
const picks = ["craft-aid", "pura-vida", "nadeem-shades", "artidio"];
export const featuredArtisans = ({ getStore, stores }: Catalogue) => { const live = picks.filter(getStore); return live.length ? live : stores.slice(0, 4).map((s) => s.slug); };

/** What the home page shows: the admin's own, or the built-in ones until those have a slide to show */
export function makeHighlights(catalogue: Catalogue): Highlight[] {
  const { home, getPiece, getStore } = catalogue;
  if (!home.some((h) => h.slides.length)) return builtIn(catalogue);
  return home.map((h) => ({
    id: h.id, name: h.name, cover: h.cover ?? h.slides.find((s) => s.image)?.image,
    slides: h.slides.map(({ tag, title, text, image, piece, store }): Slide => {
      const p = piece ? getPiece(piece) : undefined, s = store ? getStore(store) : undefined;
      return { tag, title, text, image, ...(p ? { href: `/pieces/${p.slug}`, action: seePiece(p) } : s ? { href: `/stores/${s.slug}`, action: "Visit the store" } : {}) };
    }),
  }));
}
export const seePiece = (p: Piece) => `See it, ${priceLead(p)}${rupees(p.price)}`.replace("Starting", "starting");

export function builtIn(catalogue: Catalogue): Highlight[] {
  const { getPiece, getStore, storePieces } = catalogue;
  // Both give nothing for a piece or store that is not live, so its slide is left out
  const forPiece = (slug: string, tag: string, title?: string, text?: string): Slide[] => {
    const p = getPiece(slug);
    return !p ? [] : [{ tag, title: title ?? p.name, text: text ?? p.about, image: p.image, href: `/pieces/${slug}`, action: seePiece(p) }];
  };
  const forStore = (slug: string): Slide[] => {
    const s = getStore(slug);
    return !s ? [] : [{ tag: s.name, title: s.maker, text: s.about, image: storePieces(slug)[0]?.image ?? s.cover, href: `/stores/${slug}`, action: "Visit the store" }];
  };

  // Real offers go here and show first in Today's updates. There are none yet. An example of the shape:
  // ...forPiece("woven-panel", "Offer", "10% off single panels", "Until Sunday, on every colour."),
  // This only shows the message. Change the price itself on the piece, in the partner portal.
  const offers: Slide[] = [];

  const specialities: Slide[] = [
    ...forPiece("botanical-print", "Speciality", "Made in about 4 days", "The quickest piece here. One plant, painted and printed on cotton paper."),
    ...forPiece("flower-pendant", "Speciality", "Send your own flower", "Post one from a bouquet or a garden, and Artidio sets it in clear resin."),
    ...forPiece("wedding-sneakers", "Speciality", "Matched to your outfit", "Send Nadeem Shades a photo of the fabric and the thread colours follow it."),
  ];

  const giftIdeas: Slide[] = [
    ...forPiece("flower-pendant", "Birthdays", "A flower they can keep"),
    ...forPiece("couple-canvas", "Weddings", "The two of them, painted"),
    ...forPiece("bust-planters", "Housewarmings", "Something for the new shelf"),
    ...forPiece("portrait-trio", "For parents", "Three family moments"),
  ];

  // Real customer stories go here, with the customer's permission. Put the photo in public/img. An example of the shape:
  // { tag: "Customer's name", title: "What they bought", text: "Their own words", image: "photo-file-name", href: "/pieces/fawn-shirt", action: "See the piece" },
  // While the list is empty, the highlight says stories are coming.
  const customerStories: Slide[] = [];
  const storiesSoon: Slide = { tag: "Customer love", title: "Customer stories are coming soon", text: "Photos and words from people who bought here will show up in this spot." };

  return [
    { id: "today", name: "Today’s updates", cover: "pendants", slides: [...offers, ...specialities] },
    { id: "artisans", name: "Featured artisans", cover: "couple", slides: featuredArtisans(catalogue).flatMap(forStore) },
    { id: "works", name: "Featured works", cover: "shoes", slides: ["fawn-shirt", "woven-panels", "botanical-wall", "wedding-sneakers"].flatMap((slug) => forPiece(slug, getStore(getPiece(slug)?.store ?? "")?.name ?? "")) },
    { id: "gifts", name: "Gift ideas", cover: "planters", slides: giftIdeas },
    { id: "love", name: "Customer love", cover: customerStories[0]?.image, slides: customerStories.length ? customerStories : [storiesSoon] },
  ];
}
