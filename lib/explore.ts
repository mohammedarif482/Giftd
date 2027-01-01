// What the Explore page shows and in what order. This is the one file to edit to change it.
import type { Catalogue, Piece } from "./data";

// Which pieces suit which occasion. Chosen from what each piece is, so adjust freely.
export const occasions = [
  { id: "birthdays", name: "Birthdays", line: "Something made just for them", pieces: ["flower-pendant", "botanical-print", "fawn-shirt", "bust-planter", "couple-canvas"] },
  { id: "weddings", name: "Weddings", line: "For the day, and the wall after", pieces: ["wedding-sneakers", "couple-canvas", "portrait-trio", "flower-pendant"] },
  { id: "housewarmings", name: "Housewarmings", line: "For new walls and empty shelves", pieces: ["woven-panel", "bust-planters", "botanical-wall", "botanical-print", "woven-panels", "bust-planter"] },
  { id: "parents", name: "For parents", line: "Family moments, framed", pieces: ["family-portrait", "portrait-trio", "festive-portrait", "couple-canvas"] },
];

export const prices = [
  { id: "1000", name: "Under ₹1,000", min: 0, max: 999 },
  { id: "2500", name: "₹1,000 to ₹2,500", min: 1000, max: 2500 },
  { id: "5000", name: "₹2,501 to ₹5,000", min: 2501, max: 5000 },
  { id: "more", name: "Over ₹5,000", min: 5001, max: Infinity },
];

// The page before anything is filtered: pieces, makers and occasions mixed. "big" takes two columns.
// A piece not listed here still shows, at the end.
export type Tile = { piece: string; big?: boolean } | { artist: string } | { occasion: string };
const mix: Tile[] = [
  { piece: "fawn-shirt", big: true }, { occasion: "birthdays" }, { piece: "bust-planter" }, { piece: "flower-pendant" },
  { artist: "pura-vida" }, { piece: "festive-portrait" }, { piece: "botanical-wall" }, { occasion: "weddings" },
  { piece: "couple-canvas", big: true }, { piece: "wedding-sneakers" }, { piece: "woven-panel" }, { artist: "artidio" }, { piece: "family-portrait" },
  { occasion: "housewarmings" }, { piece: "bust-planters" }, { artist: "nadeem-shades" }, { piece: "botanical-print" }, { artist: "craft-aid" }, { piece: "woven-panels" },
  { occasion: "parents" }, { piece: "portrait-trio" },
];
export const exploreTiles = ({ getPiece, getStore, findPieces }: Catalogue): Tile[] => {
  const listed = new Set(mix.map((t) => "piece" in t && t.piece));
  return [...mix.filter((t) => ("piece" in t ? getPiece(t.piece) : "artist" in t ? getStore(t.artist) : occasions.find((o) => o.id === t.occasion)?.pieces.some(getPiece))), ...findPieces({}).filter((p) => !listed.has(p.slug)).map((p) => ({ piece: p.slug }))];
};

export type ExploreQuery = { q: string; category: string; occasion: string; price: string; artist: string };
export function explorePieces({ findPieces }: Catalogue, { q, category, occasion, price, artist }: ExploreQuery): Piece[] {
  const suits = occasions.find((o) => o.id === occasion)?.pieces;
  const range = prices.find((p) => p.id === price);
  return findPieces({ q, category }).filter((p) => (!suits || suits.includes(p.slug)) && (!range || (p.price >= range.min && p.price <= range.max)) && (!artist || p.store === artist));
}
