// Sample catalogue. Everything the UI reads goes through the functions at the bottom,
// so swapping this for Supabase or an API means changing this file only.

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
  price: number; // rupees
  days: number; // typical making time
  image: string;
  alt: string;
  about: string;
  gift?: boolean;
  personalised?: boolean; // made from something the buyer sends: a photo, a flower, a fabric, an idea
  options: OptionGroup[];
};

// cover and photo are file names in public/img, without .jpg. Cover: 2400 x 600, kept clear at the lower left where the photo sits.
// Photo: 600 x 600, face in the middle. Without a photo the maker's initials show. coverAt picks which part of a tall cover shows, 0% is its top.
export type Store = { slug: string; name: string; maker: string; does: string; about: string; cover: string; coverAt?: string; photo?: string };

export const categories: { id: ShelfId; name: string }[] = [
  { id: "wear", name: "Wear" },
  { id: "home", name: "Home" },
  { id: "portraits", name: "Portraits" },
  { id: "jewellery", name: "Jewellery" },
  { id: "personalised", name: "Personalised" },
];

// The covers here stand in until the makers send their own: each is a photo of one of their pieces.
const stores: Store[] = [
  { slug: "craft-aid", name: "Craft Aid", maker: "Asha Lena", does: "Portraits and frames", about: "Portraits drawn and painted from the photos you send, framed and ready to hang.", cover: "portraits", coverAt: "62%" },
  { slug: "pura-vida", name: "Pura Vida", maker: "Monomitha", does: "Woven walls and planters", about: "Woven panels, hangings and planters for walls and corners that need something.", cover: "woven", coverAt: "55%" },
  { slug: "nadeem-shades", name: "Nadeem Shades", maker: "Nadeem sha Ahammed", does: "Embroidered clothing", about: "Hand embroidery on shirts and shoes, worked out with you before the first stitch.", cover: "shirt", coverAt: "62%" },
  { slug: "artidio", name: "Artidio", maker: "Hans Xavi", does: "Botanical art and jewellery", about: "Botanical prints and real flowers pressed into pieces you can wear.", cover: "pendants", coverAt: "45%" },
];

const frame: OptionGroup = { name: "Frame", choices: [{ name: "Natural wood" }, { name: "White" }, { name: "Black" }] };

const pieces: Piece[] = [
  { slug: "wedding-sneakers", name: "Embroidered wedding sneakers", store: "nadeem-shades", category: "wear", section: "Shoes", price: 3400, days: 18, image: "shoes", alt: "Red sneakers covered in gold floral embroidery", gift: true, personalised: true,
    about: "Soft-soled sneakers embroidered to match your outfit. Send a photo of the fabric and the thread colours follow it.",
    options: [
      { name: "Base colour", choices: [{ name: "Wedding red", swatch: "#9A3627" }, { name: "Marigold", swatch: "#C89421" }, { name: "Leaf green", swatch: "#39725C" }, { name: "Ivory", swatch: "#F1EADB" }] },
      { name: "Size", ask: true, choices: [3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ name: `UK ${n}` })) },
    ] },
  { slug: "fawn-shirt", name: "Fawn embroidered shirt", store: "nadeem-shades", category: "wear", section: "Shirts", price: 2900, days: 14, image: "shirt", alt: "Person wearing a dark shirt with a large embroidered fawn across the chest", personalised: true,
    about: "A cotton shirt with a full-chest fawn. Want a different animal? Ask, it is the same work.",
    options: [{ name: "Size", ask: true, choices: ["S", "M", "L", "XL"].map((name) => ({ name })) }, { name: "Shirt colour", choices: [{ name: "Bottle green", swatch: "#1F4A3A" }, { name: "Midnight", swatch: "#1D2438" }] }] },
  { slug: "botanical-wall", name: "Botanical gallery wall", store: "artidio", category: "home", section: "Prints", price: 7800, days: 10, image: "wall", alt: "Framed botanical prints arranged above a green sofa",
    about: "Eleven framed prints, planned as one arrangement. Comes with a paper hanging guide at full size.",
    options: [{ name: "Set", choices: [{ name: "6 frames" }, { name: "11 frames", add: 5200 }] }, frame] },
  { slug: "botanical-print", name: "Single botanical print", store: "artidio", category: "home", section: "Prints", price: 950, days: 4, image: "print", alt: "White flowers on a dark green botanical print in a gold frame", gift: true, personalised: true,
    about: "One plant, painted and printed on cotton paper. Choose the plant in a message.",
    options: [{ name: "Size", choices: [{ name: "A4" }, { name: "A3", add: 450 }] }, frame] },
  { slug: "flower-pendant", name: "Pressed flower pendant", store: "artidio", category: "jewellery", section: "Pendants", price: 650, days: 6, image: "pendants", alt: "Round pendants holding small pressed flowers", gift: true, personalised: true,
    about: "A real flower set in clear resin. You can post your own, from a bouquet or a garden.",
    options: [{ name: "Flower", choices: ["Blue", "Teal", "White", "Pink", "Yellow"].map((name) => ({ name })) }, { name: "Chain", choices: [{ name: "Gold tone" }, { name: "Silver", add: 400 }] }] },
  { slug: "couple-canvas", name: "Painted couple canvas", store: "craft-aid", category: "portraits", section: "Painted", price: 2200, days: 9, image: "couple", alt: "Hand-painted portrait of two people on a pink canvas", gift: true, personalised: true,
    about: "Acrylic on canvas, painted from one clear photo. You see a sketch before any paint goes down.",
    options: [{ name: "Size", choices: [{ name: "8 × 10 in" }, { name: "12 × 16 in", add: 900 }, { name: "16 × 20 in", add: 1900 }] }, { name: "People", choices: [{ name: "2 people" }, { name: "3 people", add: 400 }, { name: "4 people", add: 800 }] }] },
  { slug: "family-portrait", name: "Framed family portrait", store: "craft-aid", category: "portraits", section: "Illustrated", price: 1600, days: 7, image: "portrait-friends", alt: "Illustrated portrait of a family in a wooden frame", gift: true, personalised: true,
    about: "Ink and watercolour from your album, with the place you were standing drawn in behind you.",
    options: [{ name: "Size", choices: [{ name: "A5" }, { name: "A4", add: 500 }] }, frame] },
  { slug: "festive-portrait", name: "Festive portrait", store: "craft-aid", category: "portraits", section: "Illustrated", price: 1750, days: 8, image: "portrait-family", alt: "Illustrated portrait with a decorated tree in a wooden frame", gift: true, personalised: true,
    about: "A holiday scene drawn around someone you love, down to the ornaments on the tree.",
    options: [{ name: "Size", choices: [{ name: "A5" }, { name: "A4", add: 500 }] }, frame] },
  { slug: "portrait-trio", name: "Set of three portraits", store: "craft-aid", category: "portraits", section: "Illustrated", price: 4200, days: 16, image: "portraits", alt: "Three illustrated family portraits in wooden frames", personalised: true,
    about: "Three moments, one style. A good way to tell a longer story on a shelf.",
    options: [{ name: "Size", choices: [{ name: "A5" }, { name: "A4", add: 1200 }] }, frame] },
  { slug: "woven-panels", name: "Woven wall panels, set of five", store: "pura-vida", category: "home", section: "Woven", price: 5600, days: 15, image: "woven", alt: "Five blue and white woven panels in white box frames",
    about: "Five hand-woven panels in box frames. Colours and patterns can change panel by panel.",
    options: [{ name: "Colour", choices: [{ name: "Indigo", swatch: "#33527E" }, { name: "Brick", swatch: "#9A3627" }, { name: "Leaf green", swatch: "#39725C" }] }] },
  { slug: "woven-panel", name: "Single woven panel", store: "pura-vida", category: "home", section: "Woven", price: 1250, days: 6, image: "woven-detail", alt: "Close view of a diamond pattern woven panel in a white frame", gift: true,
    about: "One panel to start a wall, or to finish one.",
    options: [{ name: "Colour", choices: [{ name: "Indigo", swatch: "#33527E" }, { name: "Brick", swatch: "#9A3627" }, { name: "Leaf green", swatch: "#39725C" }] }, { name: "Size", choices: [{ name: "Small" }, { name: "Tall", add: 450 }] }] },
  { slug: "bust-planters", name: "Bust planters, set of four", store: "pura-vida", category: "home", section: "Planters", price: 3900, days: 12, image: "planters", alt: "Four white classical bust planters with air plants and roses",
    about: "Cast and finished by hand, sealed inside so they hold real plants. Plants not included.",
    options: [] },
  { slug: "bust-planter", name: "Bust planter", store: "pura-vida", category: "home", section: "Planters", price: 1100, days: 5, image: "planter-rose", alt: "White classical bust planter filled with pink roses", gift: true,
    about: "The one everybody asks about. Sealed inside, with a drain plug. Plants not included.",
    options: [{ name: "Finish", choices: [{ name: "Chalk white" }, { name: "Terracotta" }] }] },
];

const base = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";
export const img = (name: string) => `${base}/img/${name}.jpg`;
// Natural photo sizes, so the grid can keep each photo's own shape and hold its space while it loads.
const sizes: Record<string, [number, number]> = {
  couple: [736, 920], pendants: [752, 564], "planter-rose": [230, 330], planters: [564, 564], "portrait-family": [330, 340], "portrait-friends": [350, 270],
  portraits: [736, 736], print: [300, 380], shirt: [736, 981], shoes: [564, 640], wall: [564, 1002], "woven-detail": [230, 290], woven: [554, 553],
};
export const imgSize = (name: string) => { const [width, height] = sizes[name] ?? [4, 5]; return { width, height }; };
export const wordmark = `${base}/img/wordmark.png`;
export const art = (name: string) => `${base}/img/art/${name}.webp`;
export const grain = (name: string) => `${base}/img/grain/${name}.png`;
export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

export type Query = { q?: string; category?: string; gift?: boolean; sort?: string };

export function findPieces({ q = "", category, gift, sort }: Query): Piece[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = pieces.filter((p) => {
    const s = getStore(p.store)!;
    const text = [p.name, p.category, p.section, p.alt, p.about, s.name, s.maker, p.gift ? "gift" : "", p.personalised ? "personalised" : ""].join(" ").toLowerCase();
    return (!category || (category === "personalised" ? p.personalised : p.category === category)) && (!gift || p.gift) && words.every((w) => text.includes(w));
  });
  if (sort === "low") return found.sort((a, b) => a.price - b.price);
  if (sort === "high") return found.sort((a, b) => b.price - a.price);
  if (sort === "fast") return found.sort((a, b) => a.days - b.days);
  return found;
}
export const allPieces = () => pieces;
export const allStores = () => stores;
export const getPiece = (slug: string) => pieces.find((p) => p.slug === slug);
export const getStore = (slug: string) => stores.find((s) => s.slug === slug);
export const storePieces = (slug: string) => pieces.filter((p) => p.store === slug);

export type Choice = Record<string, string>;
export const defaultChoice = (p: Piece): Choice => Object.fromEntries(p.options.filter((o) => !o.ask).map((o) => [o.name, o.choices[0].name]));
export const missing = (p: Piece, choice: Choice) => p.options.find((o) => !choice[o.name])?.name.toLowerCase();
export const priceOf = (p: Piece, choice: Choice) =>
  p.options.reduce((sum, o) => sum + (o.choices.find((c) => c.name === choice[o.name])?.add ?? 0), p.price);
