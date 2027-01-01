"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Store } from "@/lib/data";
import { storeStories } from "@/lib/stories";
import { useCatalogue } from "./catalogue";
import { StoryViewer } from "./story-viewer";
import { MakerPhoto } from "./ui";

/** Puts the logo ring around a maker's picture while they have a story. Pressing it plays the story.
 *  Inside a link or a list of suggestions use "still": the ring shows, and the press belongs to what is around it. */
export function StoryRing({ store, still, className = "", children }: { store: Store; still?: boolean; className?: string; children: ReactNode }) {
  const catalogue = useCatalogue();
  const [now, setNow] = useState<number | null>(null), [open, setOpen] = useState(false);
  useEffect(() => setNow(Date.now()), [store]);
  const { story } = useMemo(() => storeStories(store, catalogue, now), [store, catalogue, now]);
  if (!story) return children;
  if (still) return <span className={`story-ring ${className}`}>{children}</span>;
  return (
    <>
      <button type="button" className={`story-ring ${className}`} aria-haspopup="dialog" aria-label={`Watch ${store.maker}’s story`} onClick={() => setOpen(true)}>{children}</button>
      {open && createPortal(<StoryViewer highlights={[story]} start={0} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

export const StoryPhoto = ({ store, still, className }: { store: Store; still?: boolean; className?: string }) => <StoryRing store={store} still={still}><MakerPhoto store={store} className={className} /></StoryRing>;
