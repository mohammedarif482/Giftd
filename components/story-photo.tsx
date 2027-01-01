"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Store } from "@/lib/data";
import { storeStories } from "@/lib/stories";
import { useCatalogue } from "./catalogue";
import { useShop } from "./shop";
import { StoryViewer } from "./story-viewer";
import { MakerPhoto } from "./ui";

/** Puts the logo ring around a maker's picture while they have a story. Pressing it plays the story.
 *  The ring turns grey once every slide has been watched in this browser. Until then, it plays from the first one that has not.
 *  Inside a link or a list of suggestions use "still": the ring shows, and the press belongs to what is around it. */
export function StoryRing({ store, still, className = "", children }: { store: Store; still?: boolean; className?: string; children: ReactNode }) {
  const catalogue = useCatalogue(), { seen } = useShop();
  const [now, setNow] = useState<number | null>(null), [from, setFrom] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), [store]);
  const { story } = useMemo(() => storeStories(store, catalogue, now), [store, catalogue, now]);
  if (!story) return children;
  const next = story.slides.findIndex((s) => !seen.includes(s.story!)), watched = next < 0;
  if (still) return <span className={`story-ring ${className}`} data-seen={watched}>{children}</span>;
  return (
    <>
      <button type="button" className={`story-ring ${className}`} data-seen={watched} aria-haspopup="dialog" aria-label={`Watch ${store.maker}’s story${watched ? " again" : ""}`} onClick={() => setFrom(Math.max(next, 0))}>{children}</button>
      {from !== null && createPortal(<StoryViewer highlights={[story]} start={0} from={from} onClose={() => setFrom(null)} />, document.body)}
    </>
  );
}

export const StoryPhoto = ({ store, still, className }: { store: Store; still?: boolean; className?: string }) => <StoryRing store={store} still={still}><MakerPhoto store={store} className={className} /></StoryRing>;
