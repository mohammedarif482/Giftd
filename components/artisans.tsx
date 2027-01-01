"use client";
import Link from "next/link";
import { img } from "@/lib/data";
import { featuredArtisans } from "@/lib/highlights";
import { useCatalogue } from "./catalogue";
import { Slider } from "./slider";
import { StoryPhoto } from "./story-photo";
import { Icon } from "./ui";

// The one card for an artisan, used wherever they are listed: home, search, the Makers list and Explore. The link on the name
// covers the whole card, except the photo while it has a story to play.
export function ArtisanCard({ slug }: { slug: string }) {
  const { getStore, storePieces } = useCatalogue();
  const s = getStore(slug)!;
  const more = storePieces(slug).filter((p) => p.image !== s.cover).slice(0, 2);
  return (
    <div className="artisan">
      <span className="artisan-cover"><img src={img(s.cover)} alt="" style={{ objectPosition: `50% ${s.coverAt ?? "50%"}` }} /><small>{s.name}</small></span>
      <span className="artisan-row"><StoryPhoto store={s} /><span className="artisan-more">{more.map((p) => <img key={p.slug} src={img(p.image)} alt="" />)}</span></span>
      <b><Link href={`/stores/${slug}`}>{s.maker}</Link></b><span className="artisan-does">{s.does}<Icon name="right" /></span>
    </div>
  );
}

export function FeaturedArtisans() {
  const featured = featuredArtisans(useCatalogue());
  if (!featured.length) return null;
  return (
    <section className="wrap artisans" aria-labelledby="artisans-title">
      <h2 id="artisans-title">Featured artisans</h2>
      <Slider>{featured.map((slug) => <li key={slug}><ArtisanCard slug={slug} /></li>)}</Slider>
    </section>
  );
}
