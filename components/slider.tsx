"use client";
import { useCallback, useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { Icon } from "./ui";

const ARROW = 44; // the strip an arrow needs at its end of the row

// A row that slides sideways when it is wider than its space, with a round arrow at each end that has more.
// Rows of equal items are sized in the CSS so that whole ones fill the space. Rows of mixed widths (tabs, filters) use
// "whole": whatever would be sliced at an edge is hidden until it fits. Swiping and the Tab key work as in any scrolling row.
export function Slider({ as = "ul", className = "", whole, children, ...rest }: { as?: "ul" | "div" | "nav"; className?: string; whole?: boolean; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  const Tag = as as "div";
  const row = useRef<HTMLElement>(null);
  const [more, setMore] = useState({ back: false, next: false });

  const look = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const back = el.scrollLeft > 2, next = el.scrollLeft < el.scrollWidth - el.clientWidth - 2;
    setMore((m) => (m.back === back && m.next === next ? m : { back, next }));
    if (!whole) return;
    const box = el.getBoundingClientRect();
    for (const item of el.children) {
      const r = item.getBoundingClientRect();
      item.toggleAttribute("data-cut", (back && r.left < box.left + ARROW - 1) || (next && r.right > box.right - ARROW + 1));
    }
  }, [whole]);
  // Not after every render: showing an arrow is one too, and measuring again for that can go round in circles
  useEffect(look, [look, children]);
  useEffect(() => {
    const el = row.current!;
    el.addEventListener("scroll", look, { passive: true });
    const size = new ResizeObserver(look);
    size.observe(el);
    // Fonts change the width of the words, not of the row
    document.fonts?.ready.then(look);
    return () => { el.removeEventListener("scroll", look); size.disconnect(); };
  }, [look]);

  const go = (by: 1 | -1) => {
    const el = row.current!;
    const box = el.getBoundingClientRect();
    let move = by * el.clientWidth;
    if (whole) {
      // Bring the first hidden item on that side to the opposite end
      const items = [...el.children].map((i) => i.getBoundingClientRect());
      const hidden = by > 0 ? items.find((r) => r.right > box.right - ARROW + 1) : items.findLast((r) => r.left < box.left + ARROW - 1);
      if (hidden) move = by > 0 ? hidden.left - box.left - ARROW : hidden.right - box.right + ARROW;
    }
    el.scrollBy({ left: move, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  // The arrows are for a mouse or a finger. The keyboard and screen readers reach every item directly.
  return (
    <div className="slider">
      <Tag {...rest} ref={row as Ref<HTMLDivElement>} className={`slide ${className}`} data-whole={whole} onFocus={(e) => { if (e.target.matches(":focus-visible")) e.target.scrollIntoView({ inline: "nearest", block: "nearest" }); }}>{children}</Tag>
      {more.back && <button type="button" className="slide-arrow back" tabIndex={-1} aria-hidden="true" onClick={() => go(-1)}><Icon name="left" /></button>}
      {more.next && <button type="button" className="slide-arrow" tabIndex={-1} aria-hidden="true" onClick={() => go(1)}><Icon name="right" /></button>}
    </div>
  );
}
