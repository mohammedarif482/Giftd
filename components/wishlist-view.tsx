"use client";
import Link from "next/link";
import { useCatalogue } from "./catalogue";
import { Masonry } from "./masonry";
import { useShop } from "./shop";
import { Icon, PieceCard } from "./ui";

export function WishlistView() {
  const { saved, ready } = useShop();
  const { pieces } = useCatalogue();
  const found = pieces.filter((p) => saved.includes(p.slug));
  if (!ready) return <main className="wrap page" aria-busy="true" />;
  return (
    <main className="wrap page">
      {found.length ? <><h1 className="big">Wishlist</h1><Masonry>{found.map((p) => <PieceCard key={p.slug} piece={p} />)}</Masonry></> : (
        <div className="empty"><Icon name="heart" /><h1 className="big">Your wishlist is empty</h1><p>Tap the heart on a piece to add it here.</p><Link href="/" className="btn solid go">Browse the market</Link></div>
      )}
    </main>
  );
}
