"use client";
import { useMemo, useState } from "react";
import { img } from "@/lib/data";
import { makeHighlights, type Highlight } from "@/lib/highlights";
import { useCatalogue } from "./catalogue";
import { Slider } from "./slider";
import { StoryViewer } from "./story-viewer";
import { Icon } from "./ui";

/** A row of highlights. Each opens in the story viewer. */
export function HighlightRow({ highlights, className = "", label = "Highlights" }: { highlights: Highlight[]; className?: string; label?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const shown = highlights.filter((h) => h.slides.length);
  return (
    <>
      <Slider className={`highlights ${className}`} aria-label={label}>
        {shown.map((h, n) => (
          <li key={h.id}><button type="button" aria-haspopup="dialog" onClick={() => setOpen(n)}><span className="ring">{h.cover ? <img src={img(h.cover)} alt="" /> : <span className="cover"><Icon name="heart" fill /></span>}</span><span className="highlight-name">{h.name}</span></button></li>
        ))}
      </Slider>
      {open !== null && <StoryViewer highlights={shown} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Giftd's own, on the home page. Makers' own highlights stay on their store pages. */
export function Highlights() {
  const catalogue = useCatalogue();
  return <HighlightRow highlights={useMemo(() => makeHighlights(catalogue), [catalogue])} />;
}
