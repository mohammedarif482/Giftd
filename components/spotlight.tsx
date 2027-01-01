"use client";
import Link from "next/link";
import { useState } from "react";
import { img } from "@/lib/data";
import { featuredArtisans } from "@/lib/highlights";
import { useCatalogue } from "./catalogue";
import { StoryRing } from "./story-photo";
import { Icon, initials } from "./ui";

// A spotlight on one maker at a time. The first in featuredArtisans opens, the arrows move on.
export function ArtistSpotlight() {
  const [at, setAt] = useState(0);
  const catalogue = useCatalogue();
  const { getStore, storePieces, tone } = catalogue;
  const featured = featuredArtisans(catalogue), count = featured.length;
  if (!count) return null;
  const slug = featured[at % count];
  const s = getStore(slug)!;
  const first = s.maker.split(" ")[0];
  return (
    <section className="wrap spotlight" aria-labelledby="spotlight-title">
      <div className="spot-head">
        <h2 id="spotlight-title">Artist spotlight</h2>
        <button type="button" className="round" aria-label="Previous artist" onClick={() => setAt((at + count - 1) % count)}><Icon name="left" /></button>
        <button type="button" className="round" aria-label="Next artist" onClick={() => setAt((at + 1) % count)}><Icon name="right" /></button>
        <span aria-live="polite">{(at % count) + 1} of {count}</span>
      </div>
      <div className="spot" data-tone={tone(slug)}>
        <div className="spot-in" key={slug}>
          {/* A photo of the maker fills the arch. Until there is one, their initials stand in front of their own work. */}
          <StoryRing store={s} className="arch"><span className="portrait">
            <img src={img(s.photo ?? s.cover)} alt={s.photo ? s.maker : ""} data-work={!s.photo} />
            {!s.photo && <span aria-hidden="true">{initials(s)}</span>}
          </span></StoryRing>
          <div className="spot-text">
            <p className="spot-does">{s.does}</p>
            <h3>{s.maker}</h3>
            <p className="spot-about">{s.about}</p>
            <div className="btns"><Link href={`/stores/${slug}`} className="btn solid go">Visit {s.name}</Link><Link href={`/messages?store=${slug}`} className="btn line"><Icon name="chat" />Message {first}</Link></div>
          </div>
          <div className="spot-work" role="group" aria-label={`Made by ${s.maker}`}>
            {storePieces(slug).slice(0, 3).map((p) => <Link key={p.slug} href={`/pieces/${p.slug}`} aria-label={p.name} title={p.name}><img src={img(p.image)} alt="" /></Link>)}
          </div>
        </div>
      </div>
    </section>
  );
}
