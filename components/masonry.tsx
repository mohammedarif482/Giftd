"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";

// Pinterest-style grid, after Gestalt's "flexible" Masonry: columns stretch to fill the row and
// each card goes to the shortest column. CSS grid does the placing (1px rows, dense flow); this
// only tells it how tall each card is. Cards stay in source order for keyboards and screen readers.
export function Masonry({ children, tight }: { children: ReactNode; tight?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current!;
    const cards = [...grid.children] as HTMLElement[];
    const fit = (card: HTMLElement) => { card.style.gridRowEnd = `span ${Math.max(1, Math.ceil(card.getBoundingClientRect().height))}`; };
    cards.forEach(fit);
    grid.dataset.ready = "true";
    const watch = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target as HTMLElement)));
    cards.forEach((card) => watch.observe(card));
    return () => watch.disconnect();
  });
  return <div ref={ref} className={tight ? "masonry tight" : "masonry"}>{children}</div>;
}
