"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";

// Pinterest-style grid, after Gestalt's "flexible" Masonry: columns stretch to fill the row and
// each card goes to the shortest column. CSS grid does the placing (1px rows, dense flow); this
// only tells it how tall each card is. Cards stay in source order for keyboards and screen readers.
// "fill" is for grids with two-column cards, which can leave holes: the card above a hole grows into it.
export function Masonry({ children, tight, fill }: { children: ReactNode; tight?: boolean; fill?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current!;
    const cards = [...grid.children] as HTMLElement[];
    const fit = (card: HTMLElement) => { card.style.gridRowEnd = `span ${Math.max(1, Math.ceil(card.getBoundingClientRect().height))}`; };
    const fillHoles = () => {
      cards.forEach((card) => { card.style.minHeight = ""; });
      cards.forEach(fit);
      const boxes = cards.map((card) => card.getBoundingClientRect());
      const room = boxes.map((a) => Math.min(...boxes.filter((b) => b.top >= a.bottom - 1 && b.left < a.right - 1 && b.right > a.left + 1).map((b) => b.top - a.bottom)));
      cards.forEach((card, n) => { if (room[n] > 2 && room[n] < Infinity) { card.style.minHeight = `${Math.floor(boxes[n].height + room[n])}px`; fit(card); } });
    };
    cards.forEach(fit);
    grid.dataset.ready = "true";
    if (fill) fillHoles();
    const watch = new ResizeObserver((entries) => fill ? fillHoles() : entries.forEach((e) => fit(e.target as HTMLElement)));
    cards.forEach((card) => watch.observe(card));
    return () => watch.disconnect();
  });
  return <div ref={ref} className={tight ? "masonry tight" : "masonry"}>{children}</div>;
}
