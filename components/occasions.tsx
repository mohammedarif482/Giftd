"use client";
import Link from "next/link";
import { img } from "@/lib/data";
import { occasions } from "@/lib/explore";
import { useCatalogue } from "./catalogue";
import { Icon } from "./ui";

// Sits between the two artist sections on the home page. Each block opens Explore on that occasion, and the last opens all of it.
// Names and pieces come from lib/explore.ts, and the photo is the occasion's first piece.
export function ShopByOccasion() {
  const { getPiece } = useCatalogue();
  const shown = occasions.map((o) => ({ ...o, found: o.pieces.flatMap((slug) => getPiece(slug) ?? []) })).filter((o) => o.found.length);
  return (
    <section className="wrap by-occasion" aria-labelledby="occasions-title">
      <h2 id="occasions-title">Shop by occasion</h2>
      <ul>
        {shown.map((o, n) => (
          <li key={o.id}><Link href={`/explore?occasion=${o.id}`} data-tone={n % 3}>
            <span><b>{o.name}</b><small>{o.found.length} {o.found.length === 1 ? "piece" : "pieces"}</small></span>
            <img src={img(o.found[0].image)} alt="" />
          </Link></li>
        ))}
        <li className="to-explore"><Link href="/explore"><Icon name="explore" /><b>Explore all</b><Icon name="right" /></Link></li>
      </ul>
    </section>
  );
}
