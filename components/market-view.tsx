"use client";
import { useRouter } from "next/navigation";
import { categories } from "@/lib/data";
import { ArtisanCard, FeaturedArtisans } from "./artisans";
import { useCatalogue } from "./catalogue";
import { CategoryTabs, SortPick, useMarket, ViewTabs, type View } from "./filters";
import { FoundMix } from "./explore-view";
import { Hero } from "./hero";
import { Masonry } from "./masonry";
import { ShopByOccasion } from "./occasions";
import { ArtistSpotlight } from "./spotlight";
import { Icon, PieceCard } from "./ui";

export function MarketView() {
  const router = useRouter();
  const catalogue = useCatalogue();
  const { q, category, gift, sort, view, set } = useMarket();
  const found = catalogue.findPieces({ q, category, gift, sort });
  const slugs = new Set(found.map((p) => p.store));
  // A search also finds makers by name, even one with nothing on sale yet
  const stores = q && !category && !gift ? catalogue.search(q).stores : catalogue.stores.filter((s) => slugs.has(s.slug));
  // All is only for a search, laid out like Explore. Without one, the page already shows makers further up.
  const show: View = view === "makers" ? "makers" : q && view !== "products" ? "all" : "products";
  const none = show === "makers" ? !stores.length : show === "products" ? !found.length : !found.length && !stores.length;
  const tabs = [...(q ? [{ id: "all" as const, n: found.length + stores.length }] : []), { id: "products" as const, n: found.length }, { id: "makers" as const, n: stores.length }];
  const title = q ? `Results for “${q}”` : categories.find((c) => c.id === category)?.name ?? "Everything handmade";

  return (
    <main>
      {/* The hero steps aside once there is a search to show results for */}
      {!q && <><Hero category={category} /><FeaturedArtisans /><ShopByOccasion /><ArtistSpotlight /><h2 className="wrap section-title">Trending</h2></>}
      <CategoryTabs />
      <div className="shelves" id="shelves"><div className="wrap page">
      {q && <h1 className="big results-title">{title}</h1>}
      <div className="bar" data-results={!!q}>
        {!q && <h3>{title}</h3>}
        <div className="tools">
          <button type="button" className="btn line gift" aria-pressed={gift} onClick={() => set({ gift: gift ? "" : "1" })}><Icon name="gift" fill={gift} />Good as a gift</button>
          <SortPick />
        </div>
        <ViewTabs tabs={tabs} show={show} onPick={(v) => set({ view: v })} />
      </div>

      {none ? (
        <div className="empty"><Icon name="search" /><h2>Nothing on the shelves for that yet</h2><p>Try fewer words, or message a maker and ask for it.</p><button type="button" className="btn solid go" onClick={() => router.push("/")}>Show everything</button></div>
      ) : show === "makers" ? (
        <div className="stores">
          {stores.map((s) => <ArtisanCard key={s.slug} slug={s.slug} />)}
        </div>
      ) : show === "all" ? (
        <div className="explore">
          <FoundMix found={found} makers={stores.map((s) => s.slug)} craft={category} makerFirst={catalogue.search(q).storeFirst} />
        </div>
      ) : (
        <Masonry key="products">{found.map((p) => <PieceCard key={p.slug} piece={p} />)}</Masonry>
      )}
      </div></div>
    </main>
  );
}
