"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { art, categories, grain } from "@/lib/data";
import { Icon } from "./ui";

// The headline as a picture: makers at work on the left, a road, and someone waiting at their front door on the right.
// Each window of the workshop is one craft. Point at it and its maker gets to work, and the bird takes that craft's gift to the door.
// The still parts are pictures drawn by art/hero.mjs. What moves is drawn here.

const red = "#a8331f", deepRed = "#7b2a1e", green = "#39725c", deepGreen = "#2b5a48", cream = "#fff6dd", gold = "#e2a21c", ink = "#3b2410";

/** A shape with a texture printed over it: weave for cloth, speck for paper, clay and feathers */
const Tex = ({ d, fill, t = "speck" }: { d: string; fill: string; t?: "speck" | "weave" }) => <><path d={d} fill={fill} /><path d={d} fill={`url(#hero-${t})`} /></>;

type Craft = { id: string; spot: [number, number]; skin: string; hair: string; top: string; bun?: boolean; work: ReactNode; gift: ReactNode };
const arm = (d: string, skin: string, top: string) => <><path d={d} stroke={top} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx={d.split(/[ L]/).at(-2)} cy={d.split(/[ L]/).at(-1)} r="4.6" fill={skin} /></>;
const heart = (x: number, y: number, s: number, c = red) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 8C-10 1-9-7-4.5-7Q-1-7 0-3.500Q1-7 4.5-7C9-7 10 1 0 8Z" fill={c} />;

// spot is where the window sits on the workshop, in the drawing's 360 by 340
const crafts: Craft[] = [
  { id: "wear", spot: [10, 44], skin: "#8a5636", hair: ink, top: green, bun: true,
    work: <><Tex d="M20 78L32 72Q38 78 44 72L56 78L51 88L48 86V104H28V86L25 88Z" fill={red} t="weave" /><circle cx="38" cy="90" r="3" fill={gold} /><g className="sew">{arm("M62 74L66 86L54 88", "#8a5636", green)}<path d="M52 88L42 82" stroke="#f3f3ee" strokeWidth="2" strokeLinecap="round" /><path d="M52 88Q60 100 44 98" stroke={gold} strokeWidth="1.5" fill="none" /></g></>,
    gift: <><Tex d="M4 14L14 8Q20 14 26 8L36 14L32 23L29 21V38H11V21L8 23Z" fill={red} t="weave" /><path d="M14 8Q20 14 26 8" stroke={deepRed} strokeWidth="2" fill="none" /><circle cx="20" cy="26" r="3.5" fill={gold} /></> },
  { id: "home", spot: [108, 44], skin: "#a86f47", hair: "#241812", top: red,
    work: <><ellipse cx="44" cy="99" rx="22" ry="4" fill={ink} /><g className="turn"><Tex d="M36 70H52L50 75Q60 82 54 97H34Q28 82 38 75Z" fill="#d2693a" /><path d="M32 84H56" stroke="#a84c23" strokeWidth="2" strokeDasharray="5 4" /></g><g className="shape">{arm("M22 74L20 88L30 86", "#a86f47", red)}{arm("M66 74L68 88L58 86", "#a86f47", red)}</g></>,
    gift: <><path d="M20 20C12 16 11 8 14 4C20 6 22 12 20 20ZM20 20C28 16 29 8 26 4C20 6 18 12 20 20Z" fill={green} /><Tex d="M8 18H32L29 38H11Z" fill="#d2693a" /><path d="M6 17H34V23H6Z" fill="#e58350" /></> },
  { id: "portraits", spot: [10, 184], skin: "#6f4229", hair: "#1d1410", top: gold,
    work: <><path d="M50 104L56 58M78 104L72 58" stroke="#7a4a1e" strokeWidth="3" /><rect x="48" y="60" width="32" height="34" fill={cream} stroke="#7a4a1e" strokeWidth="2.5" /><circle cx="64" cy="73" r="5" fill="#a86f47" /><path d="M55 92A9 10 0 0 1 73 92Z" fill={green} /><g className="paint">{arm("M26 76L34 88L46 82", "#6f4229", gold)}<path d="M44 84L56 76" stroke={ink} strokeWidth="2.2" strokeLinecap="round" /><circle cx="57" cy="75" r="2.6" fill={red} /></g></>,
    gift: <><rect x="5" y="6" width="30" height="32" fill="#7a4a1e" /><rect x="9" y="10" width="22" height="24" fill={cream} /><circle cx="20" cy="19" r="4.5" fill="#a86f47" /><path d="M12 34A8 9 0 0 1 28 34Z" fill={green} /></> },
  { id: "jewellery", spot: [110, 184], skin: "#c08a5e", hair: ink, top: "#5b2a4a", bun: true,
    work: <><circle cx="44" cy="87" r="9.5" fill="none" stroke={gold} strokeWidth="4" /><path d="M37 73L40 68H48L51 73L44 80Z" fill={red} /><g className="glint"><path d="M58 60L60 66L66 68L60 70L58 76L56 70L50 68L56 66Z" fill="#fff" /></g>{arm("M22 76L24 92L34 90", "#c08a5e", "#5b2a4a")}<g className="tap">{arm("M66 76L66 92L56 88", "#c08a5e", "#5b2a4a")}</g></>,
    gift: <><Tex d="M5 20H35V38H5Z" fill={deepGreen} /><Tex d="M8 20Q20 0 32 20Z" fill={green} /><circle cx="20" cy="22" r="6" fill="none" stroke={gold} strokeWidth="2.6" /><path d="M16 14H24L20 19Z" fill="#ff7a62" /></> },
  { id: "personalised", spot: [210, 184], skin: "#a86f47", hair: "#2a1a12", top: "#2f6f9a",
    work: <><path d="M22 84L30 76H64V100H30Z" fill={cream} stroke={gold} strokeWidth="1.5" /><circle cx="30" cy="88" r="2" fill={ink} /><path className="write" d="M36 90Q40 80 43 88T50 88T57 87" stroke={red} strokeWidth="2.2" fill="none" strokeLinecap="round" pathLength="1" /><g className="pen">{arm("M66 72L72 84L64 82", "#a86f47", "#2f6f9a")}<path d="M66 78L57 88" stroke={green} strokeWidth="3.6" strokeLinecap="round" /></g></>,
    gift: <><path d="M20 4L34 14V38H6V14Z" fill={cream} stroke={gold} strokeWidth="2" /><path d="M20 4L34 14V38H6V14Z" fill="url(#hero-speck)" /><circle cx="20" cy="13" r="2.2" fill={ink} />{heart(20, 26, 0.9)}</> },
];
const byId = (id: string) => categories.find((c) => c.id === id)!;

const Maker = ({ c }: { c: Craft }) => (
  <svg viewBox="0 0 88 104" aria-hidden="true">
    <rect className="room" width="88" height="104" /><path className="beam" d="M44-4L96 104H-8Z" />
    <image className="grain" href={grain("dark-m")} width="88" height="104" preserveAspectRatio="none" />
    <Tex d="M18 104V80Q20 63 44 62Q68 63 70 80V104Z" fill={c.top} t="weave" /><path d="M39 52H49V63A5 4 0 0 1 39 63Z" fill={c.skin} />
    <g className="nod">{c.bun && <circle cx="44" cy="22" r="7" fill={c.hair} />}<circle cx="44" cy="41" r="13.5" fill={c.skin} /><path d="M30 42A14 15 0 0 1 58 42Q52 32 44 33Q36 32 30 42Z" fill={c.hair} /><path d="M38 45Q40 47 42 45M46 45Q48 47 50 45" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round" /></g>
    {c.work}<rect className="dim" width="88" height="104" />
  </svg>
);
const Gift = ({ i }: { i: number }) => <svg viewBox="0 0 40 40">{crafts[i].gift}</svg>;

type P = { x: number; y: number };
const soft = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const curve = (a: P, b: P, c: P, d: P) => (t: number): P => { const u = 1 - t, f = (k: "x" | "y") => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]; return { x: f("x"), y: f("y") }; };

export function HeroStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), bird = useRef<HTMLDivElement>(null), carried = useRef<HTMLSpanElement>(null), perch = useRef<HTMLElement>(null), step = useRef<HTMLElement>(null);
  const windows = useRef<(HTMLAnchorElement | null)[]>([]);
  const flight = useRef<Animation | null>(null), timers = useRef<number[]>([]), pointed = useRef(false), touched = useRef(false);
  const [lit, setLit] = useState<number | null>(null);
  const [sent, setSent] = useState(0);
  const [flying, setFlying] = useState(false);
  const [door, setDoor] = useState<"" | "open" | "given">("");

  const middle = (el: Element): P => { const r = el.getBoundingClientRect(), o = root.current!.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 }; };
  const put = (p: P, tilt = 0) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%) rotate(${tilt.toFixed(1)}deg)`;
  const rest = useCallback(() => { if (bird.current && perch.current) { bird.current.style.transform = put(middle(perch.current)); bird.current.style.opacity = "1"; } }, []);

  const send = useCallback((i: number, show = false) => {
    timers.current.forEach(clearTimeout); timers.current = [];
    setLit(i); setSent(i); setDoor("");
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return setDoor("given");
    const box = root.current!.getBoundingClientRect(), from = middle(bird.current!), home = middle(perch.current!), to = middle(step.current!);
    const w = windows.current[i]!.getBoundingClientRect(), sill = { x: w.right - box.left - w.width * 0.1, y: w.top - box.top + w.height * 0.62 };
    // The bird crosses in the clear strip under the search box
    const under = root.current!.querySelector(".hero-search")!.getBoundingClientRect().bottom - box.top, low = under + (box.height - under) * 0.45, dip = (8 * low - sill.y - to.y) / 6, wide = to.x - sill.x;
    const legs: { ms: number; ease: (t: number) => number; at: (t: number) => P }[] = [
      { ms: 600, ease: soft, at: curve(from, { x: from.x, y: from.y - 34 }, { x: sill.x + 40, y: sill.y - 40 }, sill) },
      { ms: 250, ease: (t) => t, at: (t) => ({ x: sill.x, y: sill.y + Math.sin(t * Math.PI) * 5 }) },
      { ms: 1900, ease: soft, at: curve(sill, { x: sill.x + wide * 0.25, y: dip }, { x: to.x - wide * 0.25, y: dip }, to) },
      { ms: 400, ease: (t) => t, at: (t) => ({ x: to.x, y: to.y - Math.sin(t * Math.PI) * 5 }) },
      { ms: 900, ease: (t) => t * t, at: curve(to, { x: to.x + 30, y: to.y - 40 }, { x: box.width, y: to.y - 90 }, { x: box.width + 90, y: to.y - 130 }) },
      { ms: 1000, ease: (t) => 1 - (1 - t) ** 2, at: curve({ x: -90, y: home.y - 70 }, { x: home.x * 0.3, y: home.y - 80 }, { x: home.x * 0.8, y: home.y - 40 }, home) },
    ];
    const total = legs.reduce((s, l) => s + l.ms, 0), frames: Keyframe[] = [], picked = legs[0].ms + legs[1].ms / 2, given = legs[0].ms + legs[1].ms + legs[2].ms + 150;
    let t0 = 0;
    for (const l of legs) {
      const n = Math.max(2, Math.round(l.ms / 70));
      for (let k = 0; k <= n; k++) { const p = l.at(l.ease(k / n)), q = l.at(l.ease(Math.min(1, k / n + 0.02))); frames.push({ offset: Math.min(1, (t0 + (l.ms * k) / n) / total), transform: put(p, Math.max(-16, Math.min(16, (q.y - p.y) * 2.2))) }); }
      t0 += l.ms;
    }
    flight.current?.cancel();
    const go = bird.current!.animate(frames, { duration: total });
    carried.current!.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: picked / total }, { opacity: 1, offset: (picked + 120) / total }, { opacity: 1, offset: given / total }, { opacity: 0, offset: (given + 90) / total }, { opacity: 0, offset: 1 }], { duration: total });
    flight.current = go; setFlying(true);
    go.onfinish = () => { flight.current = null; setFlying(false); };
    const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
    later(given - 900, () => setDoor("open")); later(given, () => { setDoor("given"); if (show && !pointed.current) setLit(null); }); later(given + 2600, () => setDoor(""));
  }, []);

  useEffect(() => {
    rest();
    const size = new ResizeObserver(rest); size.observe(root.current!);
    let turn = 0, seen = true;
    const inView = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); inView.observe(root.current!);
    // When nobody is pointing at a window, a gift makes the trip by itself now and then
    const calm = matchMedia("(prefers-reduced-motion:reduce)");
    const busy = () => pointed.current || touched.current || flight.current || !seen || document.hidden || calm.matches || document.activeElement?.tagName === "INPUT" || !!document.querySelector("dialog[open]");
    const first = setTimeout(() => { if (!busy()) send(turn++ % crafts.length, true); }, 1600);
    const next = setInterval(() => { if (!busy()) send(turn++ % crafts.length, true); }, 11000);
    return () => { size.disconnect(); inView.disconnect(); clearTimeout(first); clearInterval(next); timers.current.forEach(clearTimeout); flight.current?.cancel(); };
  }, [rest, send]);

  const wait = useRef(0);
  const point = (i: number) => { pointed.current = true; setLit(i); clearTimeout(wait.current); wait.current = window.setTimeout(() => send(i), 90); };
  const leave = () => { pointed.current = false; clearTimeout(wait.current); setLit(null); };

  return (
    <div className="story-scene" ref={root} style={{ "--dark": `url(${grain("dark-m")})`, "--paper": `url(${grain("paper")})` } as CSSProperties}>
      <svg className="textures" width="0" height="0" aria-hidden="true"><defs>
        <pattern id="hero-weave" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 1.200H2.500M2.5 3.700H5" stroke="#fff" strokeOpacity=".3" strokeWidth="1" /><path d="M1.2 2.500V5M3.7 0V2.5" stroke="#1d1005" strokeOpacity=".24" strokeWidth="1" /></pattern>
        <pattern id="hero-speck" width="17" height="15" patternUnits="userSpaceOnUse"><path d="M2 3h1M7 1h.8M12 4h1.200M15 9h.8M4 8h1M9 7h.7M1 13h1M7 12h1.200M12 13h.8" stroke="#3b1c05" strokeOpacity=".42" strokeWidth="1.1" strokeLinecap="round" /><path d="M5 5h1M10 10h1M14 1h.9M2 10h.8M9 3h.7" stroke="#fff" strokeOpacity=".5" strokeWidth="1.1" strokeLinecap="round" /></pattern>
      </defs></svg>
      <img className="hills" src={art("hills")} alt="" />
      {children}
      <div className="story-ends">
        <nav className="workshop" aria-label="Shop by craft">
          <img src={art("workshop")} width={360} height={340} alt="" />
          <span className="sign" aria-hidden="true">Makers</span>
          {crafts.map((c, i) => (
            <Link key={c.id} ref={(el) => { windows.current[i] = el; }} href={`/?category=${c.id}#shelves`} className="craft-window" data-edge={c.spot[0] < 20} data-lit={lit === i} style={{ left: `${c.spot[0] / 3.6}%`, top: `${c.spot[1] / 3.4}%` } as CSSProperties}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") point(i); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") leave(); }}
              onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) point(i); }} onBlur={() => { touched.current = false; leave(); }}
              onPointerDown={(e) => { touched.current = e.pointerType !== "mouse"; }}
              // On a touch screen the first tap plays the window and shows its name, the second opens the craft
              onClick={(e) => { if (touched.current && lit !== i) { e.preventDefault(); send(i); } }}>
              <span className="pane"><Maker c={c} /></span><span className="name">{byId(c.id).name}<Icon name="right" /></span>
            </Link>
          ))}
          <i ref={perch} className="perch" />
        </nav>
        <div className="front-door" data-door={door} aria-hidden="true">
          <img src={art("home")} width={320} height={340} alt="" />
          <span className="sign">You</span>
          <span className="lookout"><svg viewBox="0 0 48 60"><rect width="48" height="60" fill="#fff1c4" /><g className="waiting"><Tex d="M8 60V50Q10 40 24 40Q38 40 40 50V60Z" fill={green} t="weave" /><circle cx="24" cy="28" r="10" fill="#a86f47" /><path d="M13 32V26A11 11.5 0 0 1 35 26V32Q32 22 24 22Q16 22 13 32Z" fill={ink} /><circle cx="28" cy="29" r="1.3" fill={ink} /><circle cx="21" cy="29" r="1.3" fill={ink} /></g><path d="M24 0V60M0 30H48" stroke="#fbd45a" strokeWidth="2.5" /></svg></span>
          <span className="doorway"><svg viewBox="0 0 84 138"><rect width="84" height="138" fill="#fff1c4" /><g className="owner"><path d="M34 100L32 138M50 100L52 138" stroke={ink} strokeWidth="7" strokeLinecap="round" /><Tex d="M24 104L28 72Q30 62 42 62Q54 62 56 72L60 104Z" fill={green} t="weave" /><path d="M30 72L18 84L30 92M54 72L66 84L54 92" stroke={green} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="42" cy="46" r="13" fill="#a86f47" /><path d="M28 50V44A14 15 0 0 1 56 44V50Q52 38 42 38Q32 38 28 50Z" fill={ink} /><path d="M35 47Q37 45 39 47M45 47Q47 45 49 47" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round" /><path d="M37 52Q42 57 47 52" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round" /></g></svg><span className="held"><Gift i={sent} /></span><i className="leaf" /></span>
          <span className="hearts"><svg viewBox="0 0 80 50">{heart(20, 30, 1)}{heart(44, 16, 1.4)}{heart(66, 32, 0.9)}</svg></span>
          <i ref={step} className="step" />
        </div>
      </div>
      <div className="courier" ref={bird} data-flying={flying} aria-hidden="true">
        <span className="carried" ref={carried}><svg className="string" viewBox="0 0 40 20"><path d="M20 0L10 20M20 0L30 20" stroke={ink} strokeWidth="1.6" /></svg><Gift i={sent} /></span>
        <svg viewBox="0 0 80 56"><path d="M20 32L0 22L2 34L10 36L4 44L24 42Z" fill={deepRed} /><Tex d="M14 32C14 18 34 16 46 20C48 8 70 6 70 22C70 40 54 48 40 48C24 48 14 44 14 32Z" fill={red} /><Tex d="M34 47Q50 46 58 32Q44 30 34 47Z" fill={gold} /><path d="M69 18L80 23L69 27Z" fill="#f08a24" /><circle cx="60" cy="19" r="2.6" fill="#fff" /><circle cx="60.8" cy="19" r="1.5" fill={ink} /><path className="folded" d="M20 30Q32 20 48 28Q40 42 14 40Z" fill={green} /><path className="open-wing" d="M30 32C24 18 14 6 8 2C24 0 44 10 50 30Z" fill={green} /></svg>
      </div>
    </div>
  );
}
