import Link from "next/link";
import type { CSSProperties } from "react";
import { art } from "@/lib/data";
import { FooterBird } from "./footer-bird";

// A street of makers in ink and watercolour. The pictures are drawn by art/draw.mjs: change that and run it to redraw them.
// Each shop on the street opens what it sells. The links above do the same job, so the scene is hidden from keyboards and
// screen readers. Positions are shares of the 1600 by 412 drawing.
const shops = [
  { name: "Wear", href: "/?category=wear#shelves", x: 56, y: 104, w: 186, h: 290 },
  { name: "Home", href: "/?category=home#shelves", x: 282, y: 140, w: 180, h: 254 },
  { name: "Personalised", href: "/?category=personalised#shelves", x: 474, y: 52, w: 54, h: 282 },
  { name: "Explore all", href: "/explore", x: 580, y: 90, w: 324, h: 300 },
  { name: "Portraits", href: "/?category=portraits#shelves", x: 948, y: 136, w: 182, h: 258 },
  { name: "Jewellery", href: "/?category=jewellery#shelves", x: 1138, y: 98, w: 126, h: 296 },
];
const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `${x / 16}%`, top: `${y / 4.12}%`, width: `${w / 16}%`, height: `${h / 4.12}%` });

export function FooterScene() {
  return (
    <div className="street" aria-hidden="true">
      <img className="street-sky" src={art("far")} width={1600} height={412} alt="" loading="lazy" decoding="async" />
      {[0, 1, 2].map((n) => <i key={n} className="puff" style={{ "--n": n } as CSSProperties} />)}
      <img className="street-art" src={art("street")} srcSet={`${art("street-2000")} 2000w, ${art("street")} 3200w`} sizes="(max-width:820px) 640px, 100vw" width={1600} height={412} alt="" loading="lazy" decoding="async" />
      {shops.map((s) => <Link key={s.name} href={s.href} tabIndex={-1} className="shop" style={at(s.x, s.y, s.w, s.h)}><span>{s.name}</span></Link>)}
      <img className="rider cart" src={art("cart")} width={150} height={86} alt="" loading="lazy" />
      <img className="rider cycle" src={art("cycle")} width={110} height={86} alt="" loading="lazy" />
      <FooterBird />
    </div>
  );
}

/** A needle sews its way across under the street as the page scrolls. */
export const FooterSeam = () => (
  <svg className="foot-seam" viewBox="0 0 1600 24" aria-hidden="true">
    <path className="seam-thread" d="M-10 12Q40 5 90 12T190 12T290 12T390 12T490 12T590 12T690 12T790 12T890 12T990 12T1090 12T1190 12T1290 12T1390 12T1490 12T1600 12" fill="none" stroke="var(--logo-red)" strokeWidth={2.4} strokeDasharray="13 9" strokeLinecap="round" />
    <g className="seam-needle"><path d="M-46 10Q-22 6 8 11.5Q-22 16-46 14Q-50 12-46 10Z" fill="#7d8783" /><path d="M-42 12H-34" stroke="#fbf6ea" strokeWidth={2} strokeLinecap="round" /></g>
  </svg>
);
