// Finds pieces and stores for what someone typed. It runs in the browser on the catalogue that is already loaded, so
// suggestions need no request. The results pages use the same index, so a suggestion never leads to an empty page.

// Words shoppers use for something the catalogue calls by another name. Add to it freely. Left: what is typed. Right: words that are in the catalogue.
const alike: Record<string, string> = {
  // people and occasions
  mom: "parents", mum: "parents", mummy: "parents", amma: "parents", mother: "parents", dad: "parents", papa: "parents", father: "parents", grandparents: "parents", bday: "birthdays", friend: "birthdays", sister: "birthdays", brother: "birthdays",
  anniversary: "weddings", marriage: "weddings", engagement: "weddings", bride: "weddings", groom: "weddings", bridal: "weddings", wife: "weddings couple", husband: "weddings couple", girlfriend: "couple", boyfriend: "couple", valentine: "couple", love: "couple",
  house: "housewarmings home", apartment: "home", christmas: "festive", xmas: "festive", diwali: "festive", onam: "festive", eid: "festive", holiday: "festive",
  // things
  necklace: "pendant", chain: "pendant", locket: "pendant", jewelry: "jewellery", ornament: "jewellery", accessories: "jewellery", painting: "painted", drawing: "illustrated", sketch: "illustrated", caricature: "illustrated portrait", cartoon: "illustrated", photo: "portrait", picture: "portrait frame", poster: "print", artwork: "print painted", art: "print painted",
  tshirt: "shirt", tee: "shirt", top: "shirt", kurta: "shirt", clothes: "wear clothing", apparel: "wear clothing", fashion: "wear", outfit: "wear", dress: "wear", footwear: "shoes", trainers: "sneakers", boots: "shoes", slippers: "shoes",
  pot: "planter", flowerpot: "planter", vase: "planter", garden: "planter", statue: "bust", sculpture: "bust", weaving: "woven", handloom: "woven", tapestry: "woven", macrame: "woven", hanging: "woven wall", decor: "home", decoration: "home", furnishing: "home", floral: "flower", deer: "fawn",
  // ways of saying it
  custom: "personalised", customised: "personalised", customized: "personalised", bespoke: "personalised", name: "personalised", blue: "indigo", pic: "portrait",
};
const skipped = new Set("a an the and or for of to in on with my me our his her their some gift gifts present presents under below within upto less than rs inr".split(" "));

const fold = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").toLowerCase();
const split = (s: string) => fold(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

// A word without its ending, so painting, painted and paints meet at paint
const stem = (w: string) => { const one = w.length > 3 ? w.replace(/(?:(?<=[sxzh])es|(?<=[^s])s)$/, "") : w, cut = one.replace(/(?:ery|ered|ering|ing|ed|er|ie|y)$/, ""); return cut.length > 3 ? cut : one; };
// Roughly how a word sounds, so nadim finds Nadeem, aasha finds Asha and kraft finds Craft
const sound = (w: string) => w.replace(/ph/g, "f").replace(/ck|c|q/g, "k").replace(/x/g, "ks").replace(/z/g, "s").replace(/w/g, "v").replace(/ee|ea|ie|y/g, "i").replace(/oo|ou/g, "u").replace(/([tdskgb])h/g, "$1").replace(/(.)\1+/g, "$1");

/** What was typed: the words to look for, and a highest price from things like "under 1000", "below ₹2,500" or "under 2k" */
export function parse(q: string) {
  let max = Infinity;
  const rest = q.replace(/\b(?:under|below|within|up ?to|less than)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(k\b)?/i, (_, n: string, k?: string) => { max = Number(n.replace(/,/g, "")) * (k ? 1000 : 1); return " "; });
  const all = split(rest), words = all.filter((w) => !skipped.has(w));
  // "gift" alone is a real search, "gift for mom" is a search for mom
  return { words: words.length || max < Infinity ? words : all, max };
}

/** How many letters to fix so that typed is the start of word. Stops counting once it is over the limit. */
function typos(typed: string, word: string, limit: number) {
  const width = Math.min(word.length, typed.length + limit);
  let before: number[] = [], row = Array.from({ length: width + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= width; j++) {
      const same = typed[i - 1] === word[j - 1];
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    if (Math.min(...next) > limit) return limit + 1;
    before = row; row = next;
  }
  return Math.min(...row);
}

export type Field = [text: string, weight: number];
type Seen = Map<number, number>; // which things a word describes, and how much it says about each
type Entry = { word: string; stem: string; sound: string; seen: Seen };
/** An index over things described by weighted text. The best matches come first. */
export function makeIndex<T>(items: T[], fields: (item: T) => Field[]) {
  // Each different word once. Names are also kept run together from each of their words on (ashalena, weddingsneakers), for people who leave out the space.
  const vocabulary = new Map<string, Seen>(), joined = new Map<string, Seen>();
  const put = (into: Map<string, Seen>, word: string, at: number, weight: number) => {
    let seen = into.get(word);
    if (!seen) into.set(word, (seen = new Map()));
    if (weight > (seen.get(at) ?? 0)) seen.set(at, weight);
  };
  items.forEach((item, at) => {
    for (const [text, weight] of fields(item)) {
      const words = split(text);
      words.forEach((word, i) => { put(vocabulary, word, at, weight); if (weight > 6 && i < words.length - 1) put(joined, words.slice(i, i + 4).join(""), at, weight); });
    }
  });
  for (const [typed, words] of Object.entries(alike))
    for (const word of words.split(" ")) for (const form of [word, `${word}s`]) vocabulary.get(form)?.forEach((weight, at) => put(vocabulary, typed, at, weight * 0.6));
  const list = (from: Map<string, Seen>): Entry[] => [...from].map(([word, seen]) => ({ word, stem: stem(word), sound: sound(word), seen }));
  const entries = list(vocabulary), runs = list(joined), both = [...entries, ...runs];

  // From the surest way to match to the loosest. Each is only tried when the ones before it found nothing.
  const find = (typed: string): Seen => {
    const hits: Seen = new Map();
    const take = (seen: Seen, times: number) => seen.forEach((weight, at) => { if (weight * times > (hits.get(at) ?? 0)) hits.set(at, weight * times); });
    const root = stem(typed), heard = sound(typed);
    for (const e of entries) {
      if (e.word === typed) take(e.seen, 3);
      else if (e.stem === root) take(e.seen, 2.5);
      else if (e.word.startsWith(typed)) take(e.seen, 2);
      else if (typed.length > 2 && e.word.includes(typed)) take(e.seen, 0.8);
    }
    if (hits.size || typed.length < 3) return hits;
    for (const e of runs) if (e.word.startsWith(typed)) take(e.seen, 2);
    if (hits.size) return hits;
    for (const e of both) if (e.sound.startsWith(heard)) take(e.seen, 1.5);
    if (hits.size || typed.length < 4) return hits;
    for (let limit = 1; limit <= (typed.length > 5 ? 2 : 1) && !hits.size; limit++)
      for (const e of both) {
        // Few people get the first letter wrong, so that counts for less
        if (e.word.length >= typed.length - limit && typos(typed, e.word, limit) <= limit) take(e.seen, (e.word[0] === typed[0] ? 1 : 0.4) / limit);
      }
    return hits;
  };
  // While someone types, every word but the last stays the same
  const known = new Map<string, Seen>();
  const lookup = (typed: string) => {
    let hits = known.get(typed);
    if (!hits) { if (known.size > 300) known.clear(); known.set(typed, (hits = find(typed))); }
    return hits;
  };

  /** Things that match every word. loose: if there are none, the ones that match the most words. */
  return (words: string[], loose = false): { item: T; score: number }[] => {
    const scores = new Map<number, { n: number; score: number }>();
    let most = 0;
    for (const word of words) lookup(word).forEach((score, at) => { const s = scores.get(at) ?? { n: 0, score: 0 }; s.n++; s.score += score; scores.set(at, s); most = Math.max(most, s.n); });
    const need = loose ? most : words.length;
    return [...scores].filter(([, s]) => s.n === need).sort((a, b) => b[1].score - a[1].score || a[0] - b[0]).map(([at, s]) => ({ item: items[at], score: s.score }));
  };
}

/** Cuts text into parts, marking the starts of words that were typed, to show in bold */
export function marked(text: string, words: string[]): { text: string; on: boolean }[] {
  return text.split(/([^\p{L}\p{M}\p{N}'’]+)/u).flatMap((part) => {
    const plain = fold(part), hit = words.filter((w) => plain.startsWith(w)).sort((a, b) => b.length - a.length)[0];
    return !part ? [] : hit ? [{ text: part.slice(0, hit.length), on: true }, { text: part.slice(hit.length), on: false }].filter((p) => p.text) : [{ text: part, on: false }];
  });
}
