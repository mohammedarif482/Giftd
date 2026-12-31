import Link from "next/link";
import { getStore, img, storePieces } from "@/lib/data";
import { featuredArtisans } from "@/lib/highlights";
import { Slider } from "./slider";
import { Icon, MakerPhoto } from "./ui";

// The one card for an artisan, used wherever they are listed: home, the Makers list and Explore
export function ArtisanCard({ slug }: { slug: string }) {
  const s = getStore(slug)!;
  const more = storePieces(slug).filter((p) => p.image !== s.cover).slice(0, 2);
  return (
    <Link href={`/stores/${slug}`} className="artisan">
      <span className="artisan-cover"><img src={img(s.cover)} alt="" style={{ objectPosition: `50% ${s.coverAt ?? "50%"}` }} /><small>{s.name}</small></span>
      <span className="artisan-row"><MakerPhoto store={s} /><span className="artisan-more">{more.map((p) => <img key={p.slug} src={img(p.image)} alt="" />)}</span></span>
      <b>{s.maker}</b><span className="artisan-does">{s.does}<Icon name="right" /></span>
    </Link>
  );
}

export function FeaturedArtisans() {
  return (
    <section className="wrap artisans" aria-labelledby="artisans-title">
      <h2 id="artisans-title">Featured artisans</h2>
      <Slider>{featuredArtisans.map((slug) => <li key={slug}><ArtisanCard slug={slug} /></li>)}</Slider>
    </section>
  );
}
