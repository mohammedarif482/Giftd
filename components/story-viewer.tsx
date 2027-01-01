"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { img } from "@/lib/data";
import type { Highlight } from "@/lib/highlights";
import { useShop } from "./shop";
import { Icon } from "./ui";

/** Plays highlights one slide at a time, from the one at "start", and its slide "from". Used by the home page and by stores. Render it to open it, and stop rendering it in onClose. */
export function StoryViewer({ highlights, start, from = 0, onClose }: { highlights: Highlight[]; start: number; from?: number; onClose: () => void }) {
  const { prefs, see } = useShop();
  const [at, setAt] = useState({ h: start, i: from });
  const [paused, setPaused] = useState(!prefs.autoplay);
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  const press = useRef({ x: 0, y: 0, time: 0 });
  const moved = useRef(false); // the press was a swipe or a hold, so the click that follows it is not a tap

  useEffect(() => { if (!box.current!.open) box.current!.showModal(); }, []);
  const close = () => box.current?.close();
  // Past the last slide comes the next highlight, and past the last highlight the viewer closes
  const step = (by: 1 | -1) => {
    const i = at.i + by;
    if (highlights[at.h].slides[i]) return setAt({ h: at.h, i });
    const h = at.h + by;
    if (highlights[h]) return setAt({ h, i: by > 0 ? 0 : highlights[h].slides.length - 1 });
    if (by > 0) close();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  };
  const onPointerDown = (e: PointerEvent) => { press.current = { x: e.clientX, y: e.clientY, time: e.timeStamp }; moved.current = false; setHeld(true); };
  const onPointerUp = (e: PointerEvent) => {
    setHeld(false);
    const x = e.clientX - press.current.x, y = e.clientY - press.current.y;
    moved.current = Math.hypot(x, y) > 12 || e.timeStamp - press.current.time > 400;
    if (y > 90 && y > Math.abs(x)) close();
    else if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) step(x < 0 ? 1 : -1);
  };
  const tap = (by: 1 | -1) => { if (!moved.current) step(by); moved.current = false; };

  const now = highlights[at.h], slide = now.slides[at.i];
  useEffect(() => { if (slide.story) see(slide.story); }, [slide.story, see]);
  return (
    <dialog ref={box} className="story" aria-label={now.name} onClose={onClose} onKeyDown={onKeyDown} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div className="story-card" data-still={paused || held}>
        <div className="story-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => setHeld(false)}>
          {slide.image ? <img key={`${at.h}-${at.i}`} src={img(slide.image)} alt="" draggable={false} /> : <span className="cover"><Icon name="heart" fill /></span>}
          <button type="button" className="story-side" aria-label="Previous" disabled={!at.h && !at.i} onClick={() => tap(-1)}><Icon name="left" /></button>
          <button type="button" className="story-side" aria-label="Next" onClick={() => tap(1)}><Icon name="right" /></button>
        </div>
        <div className="story-top">
          {/* The running bar is the timer: when it fills, the next slide comes. With reduced motion it stays still and nothing moves on by itself. */}
          <div className="story-bars" aria-hidden="true">{now.slides.map((s, i) => <i key={`${at.h}-${i}-${i === at.i}`} data-state={i < at.i ? "done" : i === at.i ? "now" : "next"}><b onAnimationEnd={() => step(1)} /></i>)}</div>
          <div className="story-name"><b>{now.name}</b>
            <button type="button" className="story-pause" aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused(!paused)}><Icon name={paused ? "play" : "pause"} fill /></button>
            <button type="button" aria-label="Close" onClick={close}><Icon name="close" /></button>
          </div>
        </div>
        <div className="story-text" aria-live={paused ? "polite" : "off"}>
          <small>{slide.tag}</small><h2>{slide.title}</h2>{slide.text && <p>{slide.text}</p>}
          {slide.href && <Link href={slide.href} className="btn solid wide">{slide.action}</Link>}
        </div>
      </div>
    </dialog>
  );
}
