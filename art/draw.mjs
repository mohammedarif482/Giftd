// Draws the footer's street of makers in loose ink and watercolour, as pictures in public/img/art.
// Everything is drawn by the code below, so to change the art, edit it and run:  node art/draw.mjs
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { paint, root } from "./paint.mjs";

const word = readFileSync(join(root, "lib/wordmark.ts"), "utf8").match(/wordmarkPath = "([^"]+)"/)[1];

// ---------- the hand ----------
let seed = 5;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const j = (a = 1) => (rnd() - 0.5) * 2 * a;
const pick = (list) => list[Math.floor(rnd() * list.length)];
const C = { ink: "#33291f", red: "#a8331f", rose: "#d9816a", gold: "#dda01f", pale: "#ecc766", green: "#2f7a5e", sage: "#86b39f", mist: "#cfdccf", sand: "#e6cf9c", brown: "#8a5a34", clay: "#c4703f", paper: "#fdf9f0" };
const skins = ["#8a5636", "#a86f47", "#6f4229", "#c08a5e"];
let out = [];
const put = (s) => out.push(s);
const fmt = (p) => p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
// a line drawn by hand: walks from point to point, never quite straight, and runs on a touch past the end
function walk(pts, amp = 0.7, over = 1.6) {
  const res = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(len / 13));
    const bow = j(Math.min(1.5, len / 60)), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, s = Math.sin(Math.PI * t) * bow; res.push([a[0] + (b[0] - a[0]) * t + nx * s + j(amp) * 0.5, a[1] + (b[1] - a[1]) * t + ny * s + j(amp) * 0.5]); }
  }
  if (over && res.length > 1) { const [a, b] = [res.at(-2), res.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; res.push([b[0] + ((b[0] - a[0]) / l) * rnd() * over, b[1] + ((b[1] - a[1]) / l) * rnd() * over]); }
  return res;
}
const line = (pts, w = 1.1, o = 0.86, color = C.ink) => { put(`<path class="i" d="M${fmt(walk(pts))}" stroke="${color}" stroke-width="${w}" opacity="${o}"/>`); if (w >= 1 && rnd() < 0.45) put(`<path class="i" d="M${fmt(walk(pts, 1.4, 3))}" stroke="${color}" stroke-width="${w * 0.6}" opacity="${o * 0.55}"/>`); };
const curve = (cx, cy, rx, ry, a0 = 0, a1 = 360, w = 1.1, o = 0.86, color = C.ink) => { const n = Math.max(8, Math.round((Math.max(rx, ry) * Math.abs(a1 - a0)) / 57 / 5)); const f = () => Array.from({ length: n + 1 }, (_, i) => { const t = ((a0 + ((a1 - a0 + (a1 - a0 >= 360 ? 12 : 0)) * i) / n) * Math.PI) / 180, k = 1 + j(0.018); return [cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]; }); put(`<path class="i" d="M${fmt(f())}" stroke="${color}" stroke-width="${w}" opacity="${o}"/>`); if (rx > 9 && rnd() < 0.6) put(`<path class="i" d="M${fmt(f())}" stroke="${color}" stroke-width="${w * 0.6}" opacity="${o * 0.5}"/>`); };
const pgon = (pts, w, o) => pts.forEach((p, i) => line([p, pts[(i + 1) % pts.length]], w, o));
const box = (x, y, w, h, lw, o) => pgon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], lw, o);
const P = (pts) => `M${fmt(pts)}Z`;
const R = (x, y, w, h) => P([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const E = (cx, cy, rx, ry = rx, a0 = 0, a1 = 360) => P(Array.from({ length: 25 }, (_, i) => { const t = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }));
// watercolour: laid down a little off the line
const wash = (d, color, o = 0.75, kind = "wash", off = 1.6) => put(`<g filter="url(#${kind})" opacity="${o}"><path d="${d}" fill="${color}" transform="translate(${j(off).toFixed(1)} ${j(off).toFixed(1)})"/></g>`);
const dab = (d, color, o = 0.85) => wash(d, color, o, "dab", 0.6);
const blank = (d, o = 1) => put(`<path d="${d}" fill="${C.paper}" opacity="${o}"/>`);
let clip = 0;
const hatch = (d, [x, y, w, h], gap = 5, slope = 0.55, o = 0.4, lw = 0.7) => { const id = `h${clip++}`; put(`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`); for (let i = x - h * slope; i < x + w; i += gap + j(gap * 0.25)) line([[i + h * slope, y], [i, y + h]], lw, o); put("</g>"); };
const inside = (d, draw) => { const id = `h${clip++}`; put(`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`); draw(); put("</g>"); };
const win = (x, y, w, h, fill) => { if (fill) dab(R(x, y, w, h), fill, 0.7); box(x, y, w, h, 0.9, 0.8); line([[x + w / 2, y], [x + w / 2, y + h]], 0.6, 0.6); line([[x, y + h / 2], [x + w, y + h / 2]], 0.6, 0.6); };
const archWin = (x, y, w, h, fill) => { const r = w / 2, d = P([[x, y + h], ...Array.from({ length: 13 }, (_, i) => [x + r - r * Math.cos((Math.PI * i) / 12), y + r - r * Math.sin((Math.PI * i) / 12)]), [x + w, y + h]]); if (fill) dab(d, fill, 0.72); line([[x, y + r], [x, y + h], [x + w, y + h], [x + w, y + r]], 0.95); curve(x + r, y + r, r, r, 180, 360, 0.95); return d; };
const awning = (x, y, w, h, colors, n = 7) => { const s = w / n; blank(P([[x + 5, y], [x + w - 5, y], [x + w, y + h], [x, y + h]])); for (let i = 0; i < n; i++) { const c = colors[i % colors.length]; if (c) dab(P([[x + 5 + ((w - 10) * i) / n, y], [x + 5 + ((w - 10) * (i + 1)) / n, y], [x + s * (i + 1), y + h], [x + s * i, y + h]]) , c, 0.8); line([[x + 5 + ((w - 10) * i) / n, y], [x + s * i, y + h]], 0.7, 0.6); curve(x + s * (i + 0.5), y + h, s / 2, 4.5, 0, 180, 0.9); if (c) dab(E(x + s * (i + 0.5), y + h, s / 2, 4.5, 0, 180), c, 0.8); } line([[x + 5, y], [x + w - 5, y]]); line([[x, y + h], [x + w, y + h]], 0.8); line([[x + w - 5, y], [x + w, y + h]]); line([[x + 5, y], [x, y + h]]); };
const tree = (x, y, r, c = C.green) => { line([[x, y], [x + 1, y - r * 1.3]], 1.6); line([[x, y - r * 0.9], [x + r * 0.35, y - r * 1.5]], 0.9); for (let i = 0; i < 6; i++) { const a = i * 1.1 + j(0.3), cx = x + Math.cos(a) * r * 0.5, cy = y - r * 1.75 + Math.sin(a) * r * 0.45, q = r * (0.52 + rnd() * 0.18); wash(E(cx, cy, q), i % 3 ? c : C.sage, 0.42); curve(cx, cy, q, q * 0.95, j(90), 300 + j(60), 0.7, 0.55); } };
const flower = (x, y, r, c) => { for (let i = 0; i < 5; i++) dab(E(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * 0.62), c, 0.85); curve(x, y, r * 0.5, r * 0.5, 0, 360, 0.7); dab(E(x, y, r * 0.5), C.gold, 1); };
const gift = (x, y, w, h, c, rib) => { blank(R(x, y, w, h)); dab(R(x, y, w, h), c, 0.9); dab(R(x + w * 0.4, y, w * 0.2, h), rib, 1); box(x, y, w, h, 1); line([[x + w * 0.4, y], [x + w * 0.4, y + h]], 0.6); line([[x + w * 0.6, y], [x + w * 0.6, y + h]], 0.6); curve(x + w * 0.32, y - w * 0.12, w * 0.19, w * 0.13, 0, 360, 0.9); curve(x + w * 0.68, y - w * 0.12, w * 0.19, w * 0.13, 0, 360, 0.9); dab(E(x + w * 0.32, y - w * 0.12, w * 0.19, w * 0.13), rib, 0.9); dab(E(x + w * 0.68, y - w * 0.12, w * 0.19, w * 0.13), rib, 0.9); };
const pot = (x, y, w, h, c) => { const d = P([[x - w * 0.3, y - h], [x + w * 0.3, y - h], [x + w * 0.22, y - h * 0.82], [x + w * 0.5, y - h * 0.5], [x + w * 0.42, y - h * 0.15], [x + w * 0.24, y], [x - w * 0.24, y], [x - w * 0.42, y - h * 0.15], [x - w * 0.5, y - h * 0.5], [x - w * 0.22, y - h * 0.82]]); blank(d); dab(d, c, 0.85); line([[x - w * 0.3, y - h], [x + w * 0.3, y - h]], 0.9); line([[x + w * 0.3, y - h], [x + w * 0.22, y - h * 0.82], [x + w * 0.5, y - h * 0.5], [x + w * 0.42, y - h * 0.15], [x + w * 0.24, y], [x - w * 0.24, y], [x - w * 0.42, y - h * 0.15], [x - w * 0.5, y - h * 0.5], [x - w * 0.22, y - h * 0.82], [x - w * 0.3, y - h]], 0.95); line([[x - w * 0.46, y - h * 0.55], [x + w * 0.46, y - h * 0.55]], 0.6, 0.6); };

// ---------- people ----------
function person(x, y, { s = 1, top = C.red, low = C.ink, dir = 1, wear = "shirt", sit = false, hair = "short", carry, arms = "front" } = {}) {
  const p = (a, b) => [x + a * s * dir, y + b * s], skin = pick(skins), hipY = sit ? -13 : -20;
  if (sit) { line([p(0, -13), p(11, -13), p(12, 0), p(15, 0)], 1.5); line([p(0, -11), p(9, -10), p(8, 0)], 1.1); box(...(dir > 0 ? p(-7, -10) : p(7, -10)), 13 * s, 10 * s, 0.9); }
  else if (wear === "sari") { const d = P([p(-6, -22), p(6, -22), p(10, -1), p(-9, -1)]); blank(d); dab(d, low, 0.85); line([p(-6, -22), p(-9, -1), p(10, -1), p(6, -22)], 1); line([p(0, -20), p(-3, -2)], 0.6, 0.6); line([p(3, -20), p(4, -2)], 0.6, 0.6); line([p(-8.5, -4), p(9.5, -4)], 0.7, 0.8, C.gold); }
  else { line([p(-2, hipY), p(-5, -9), p(-7, 0), p(-3.5, 0)], 1.7); line([p(2, hipY), p(5, -10), p(6, 0), p(10, 0)], 1.7); }
  const t = sit ? 7 : 0, long = wear === "kurta" && !sit ? 8 : 0;
  const body = P([p(-6, -40 + t), p(6, -40 + t), p(8, hipY + long), p(-8, hipY + long)]); blank(body); dab(body, top, 0.92); line([p(-6, -40 + t), p(-8, hipY + long), p(8, hipY + long), p(6, -40 + t), p(-6, -40 + t)], 1.05);
  if (wear === "sari") { const sash = P([p(-6, -40 + t), p(-1, -40 + t), p(8, -22), p(3, -20)]); dab(sash, low, 1); line([p(-6, -40 + t), p(3, -20)], 0.8); line([p(-1, -40 + t), p(8, -23)], 0.8); }
  const head = p(1, -47 + t); blank(E(...head, 5.2 * s)); dab(E(...head, 5.2 * s), skin, 0.95); curve(...head, 5.2 * s, 5.4 * s, 0, 360, 1); 
  dab(E(head[0] - 1.2 * s * dir, head[1] - 1.8 * s, 5.8 * s, 4.6 * s, 175, 365), C.ink, 1);
  if (hair === "bun") { dab(E(head[0] - 6 * s * dir, head[1] - 1 * s, 3 * s), C.ink, 1); dab(E(head[0] - 6 * s * dir, head[1] - 3.5 * s, 1.4 * s), C.rose, 1); }
  if (hair === "long") dab(P([p(-5, -50 + t), p(-1, -50 + t), p(-4, -34 + t), p(-8, -34 + t)]), C.ink, 1);
  if (hair === "turban") { dab(E(head[0], head[1] - 3 * s, 6.6 * s, 4.4 * s), C.gold, 1); curve(head[0], head[1] - 3 * s, 6.6 * s, 4.4 * s, 170, 370, 0.9); }
  put(`<circle cx="${head[0] + 2.4 * s * dir}" cy="${head[1]}" r="${0.7 * s}" fill="${C.ink}"/>`);
  if (arms === "front") { line([p(-4, -37 + t), p(3, -29 + t), p(12, -29 + t)], 1.4); line([p(5, -37 + t), p(12, -29 + t)], 1.2); }
  if (arms === "down") { line([p(-6, -38 + t), p(-10, -22 + t)], 1.4); line([p(6, -38 + t), p(10, -23 + t)], 1.4); }
  if (arms === "up") { line([p(5, -38 + t), p(13, -44 + t), p(17, -52 + t)], 1.4); line([p(-6, -38 + t), p(-9, -24 + t)], 1.4); }
  if (carry) carry(p, s);
}
const holding = (c, rib, w = 15) => (p, s) => { const [a, b] = p(15, -28); gift(a - (w * s) / 2, b - 11 * s, w * s, 13 * s, c, rib); };
const stack = (p, s) => { const [a, b] = p(15, -27); gift(a - 9 * s, b - 9 * s, 18 * s, 11 * s, C.green, C.pale); gift(a - 7 * s, b - 20 * s, 14 * s, 9 * s, C.red, C.gold); gift(a - 5 * s, b - 29 * s, 10 * s, 7 * s, C.gold, C.red); };
const bagIn = (c) => (p, s) => { const [a, b] = p(11, -20); blank(R(a - 5 * s, b, 11 * s, 13 * s)); dab(R(a - 5 * s, b, 11 * s, 13 * s), c, 0.95); box(a - 5 * s, b, 11 * s, 13 * s, 0.95); curve(a, b, 3 * s, 4 * s, 180, 360, 0.9); };
const balloon = (c) => (p, s) => { const [a, b] = p(17, -52), t = [a + 4, b - 34]; line([[a, b], [a + 2, b - 14], t], 0.7, 0.7); dab(E(t[0], t[1] - 11, 9, 11), c, 0.85); curve(t[0], t[1] - 11, 9, 11, 0, 360, 1); };

const G = 332; // where the buildings stand

function far() {
  // the sun, and big loose washes of sky
  wash("M60 210Q40 120 150 90Q210 20 340 44Q430 10 500 70Q560 60 570 130Q640 170 560 210Q420 250 300 226Q160 262 60 210Z", C.mist, 0.5, "sky", 0);
  wash("M930 150Q960 60 1080 66Q1150 10 1260 40Q1390 20 1450 90Q1560 100 1550 180Q1500 250 1370 230Q1230 262 1120 226Q960 236 930 150Z", C.sand, 0.42, "sky", 0);
  wash("M620 120Q700 40 800 60Q900 50 960 130Q900 180 800 160Q700 190 620 120Z", C.sand, 0.3, "sky", 0);
  wash(E(1052, 84, 36), C.gold, 0.85, "sky", 0); wash("M1020 122Q1052 146 1094 116Q1076 142 1042 142Z", C.rose, 0.7, "sky", 0);
  curve(1052, 84, 37, 37, 20, 350, 0.9, 0.5);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283 + 0.15; line([[1052 + 48 * Math.cos(a), 84 + 48 * Math.sin(a)], [1052 + (58 + (i % 2) * 7) * Math.cos(a), 84 + (58 + (i % 2) * 7) * Math.sin(a)]], 0.9, 0.5, C.gold); }
  // far roofs
  [[16, 170, 60, C.mist], [246, 196, 40, C.sand], [420, 180, 46, C.mist], [540, 150, 40, C.sand], [880, 170, 56, C.mist], [1080, 190, 44, C.sand], [1232, 176, 44, C.mist], [1390, 186, 50, C.sand], [1540, 160, 52, C.mist]].forEach(([x, y, w, c]) => { wash(P([[x, y + 14], [x + w / 2, y - 10], [x + w, y + 14], [x + w, G], [x, G]]), c, 0.6, "sky", 0); line([[x, y + 14], [x + w / 2, y - 10], [x + w, y + 14]], 0.7, 0.28); });
  [[640, 70], [662, 62], [980, 64], [1000, 76], [390, 58]].forEach(([x, y]) => line([[x - 7, y - 3], [x - 2, y - 5], [x, y], [x + 3, y - 5], [x + 8, y - 4]], 0.8, 0.6));
}

function weaver(x) { // a tall house with cloth hanging from it, and a loom downstairs
  const w = 170, body = P([[x, 168], [x + w, 168], [x + w, G], [x, G]]), roof = P([[x - 10, 170], [x + w / 2, 104], [x + w + 10, 170]]);
  blank(body); blank(roof); wash(roof, C.green, 0.78); pgon([[x - 10, 170], [x + w / 2, 104], [x + w + 10, 170]]); hatch(roof, [x - 10, 104, w + 20, 66], 7, 0.9, 0.42);
  box(x, 170, w, G - 170); curve(x + w / 2, 144, 11, 11); wash(E(x + w / 2, 144, 11), C.pale, 0.9); line([[x + w / 2 - 11, 144], [x + w / 2 + 11, 144]], 0.7); line([[x + w / 2, 133], [x + w / 2, 155]], 0.7);
  wash(R(x + w - 34, 172, 34, 60), C.sand, 0.5); hatch(R(x + w - 30, 172, 30, 60), [x + w - 30, 172, 30, 60], 5);
  win(x + 14, 182, 20, 28, C.pale); win(x + w - 32, 182, 20, 28, C.rose);
  // balcony with three cloths
  line([[x + 42, 184], [x + 128, 184]], 1.6);
  [[x + 45, 24, 48, C.red, "zig"], [x + 73, 24, 58, C.gold, "bar"], [x + 101, 24, 44, C.green, "dia"]].forEach(([a, cw, h, c, kind]) => { const d = R(a, 185, cw, h); blank(d); dab(d, c, 0.85); box(a, 185, cw, h, 1); inside(d, () => { for (let yy = 190; yy < 185 + h; yy += 8) { if (kind === "zig") line(Array.from({ length: 7 }, (_, i) => [a + i * 4, yy + (i % 2 ? 4 : 0)]), 1.1, 0.95, C.paper); if (kind === "bar") line([[a, yy], [a + cw, yy]], yy % 16 < 8 ? 2.4 : 0.9, 0.9, yy % 16 < 8 ? C.red : C.paper); if (kind === "dia") for (let i = 0; i < 3; i++) dab(P([[a + 4 + i * 8, yy], [a + 8 + i * 8, yy + 3], [a + 4 + i * 8, yy + 6], [a + i * 8, yy + 3]]), C.paper, 1); } }); for (let i = 0; i < 7; i++) line([[a + 1.5 + i * 3.6, 185 + h], [a + 1.5 + i * 3.6, 190 + h]], 0.7, 0.8); });
  // the open workshop
  const room = R(x + 14, 256, w - 28, G - 256); blank(room); wash(room, C.sand, 0.55); hatch(room, [x + 14, 256, w - 28, 26], 6, 1, 0.3); awning(x + 6, 240, w - 12, 15, [C.red, null], 9); box(x + 14, 258, w - 28, G - 258);
  [[24, C.red], [42, C.gold], [60, C.green], [78, C.rose], [96, C.gold], [114, C.red], [132, C.green]].forEach(([a, c], i) => { const h = 44 + (i % 3) * 8, d = R(x + a, G - h, 14, h); blank(d); dab(d, c, 0.9); box(x + a, G - h, 14, h, 0.9); curve(x + a + 7, G - h, 7, 3, 0, 360, 0.9); inside(d, () => { for (let yy = G - h + 8; yy < G; yy += 9) line([[x + a, yy], [x + a + 14, yy]], i % 2 ? 1.6 : 0.8, 0.8, C.paper); }); });
}
function potter(x) { // a brick kiln with a smoking chimney, shelves of pots
  const kiln = P([[x, G], [x, 262], ...Array.from({ length: 17 }, (_, i) => [x + 48 - 48 * Math.cos((Math.PI * i) / 16), 262 - 62 * Math.sin((Math.PI * i) / 16)]), [x + 96, G]]);
  const ch = R(x + 60, 148, 20, 70); blank(ch); wash(ch, C.clay, 0.8); box(x + 60, 148, 20, 70); box(x + 57, 142, 26, 8); hatch(ch, [x + 60, 148, 20, 70], 6, 0.2, 0.4);
  [[70, 128, 8], [78, 112, 11], [70, 92, 14], [84, 70, 18]].forEach(([a, b, r], i) => { wash(E(x + a, b, r), C.mist, 0.55 - i * 0.07, "sky", 0); curve(x + a, b, r, r * 0.8, 150 + i * 40, 400 + i * 30, 0.8, 0.45 - i * 0.05); });
  blank(kiln); wash(kiln, C.clay, 0.62); curve(x + 48, 262, 48, 62, 180, 360); line([[x, 262], [x, G]]); line([[x + 96, 262], [x + 96, G]]);
  inside(kiln, () => { for (let r = 0, yy = 210; yy < G; yy += 11, r++) { line([[x, yy], [x + 96, yy]], 0.6, 0.45); for (let xx = x + (r % 2 ? 4 : 12); xx < x + 96; xx += 17) line([[xx, yy], [xx, yy + 11]], 0.6, 0.4); } });
  const mouth = P([[x + 26, G], [x + 26, 292], ...Array.from({ length: 11 }, (_, i) => [x + 48 - 22 * Math.cos((Math.PI * i) / 10), 292 - 22 * Math.sin((Math.PI * i) / 10)]), [x + 70, G]]); blank(mouth); dab(mouth, C.ink, 0.85); wash(P([[x + 32, G], [x + 40, 304], [x + 46, 318], [x + 52, 296], [x + 60, 316], [x + 65, G]]), C.gold, 1); wash(P([[x + 40, G], [x + 48, 312], [x + 57, G]]), C.red, 1); curve(x + 48, 292, 22, 22, 180, 360, 1.3);
  // shelves
  const sx = x + 100; blank(R(sx, 236, 70, G - 236)); wash(R(sx, 236, 70, G - 236), C.sand, 0.45); awning(sx - 4, 222, 80, 14, [C.gold, null], 6); box(sx, 238, 70, G - 238); [268, 298].forEach((yy) => line([[sx, yy], [sx + 70, yy]], 1.4));
  [[12, 267, 16, 20, C.clay], [33, 267, 12, 24, C.green], [54, 267, 20, 17, C.gold], [13, 297, 18, 22, C.gold], [36, 297, 20, 18, C.red], [57, 297, 13, 22, C.sage], [16, G, 24, 26, C.red], [46, G, 28, 28, C.clay]].forEach(([a, b, w, h, c]) => pot(sx + a, b, w, h, c));
}
function pencilTower(x) {
  const w = 44, d = R(x, 118, w, G - 118); blank(d); wash(R(x, 118, w * 0.36, G - 118), C.pale, 0.9); wash(R(x + w * 0.36, 118, w * 0.36, G - 118), C.gold, 0.9); wash(R(x + w * 0.72, 118, w * 0.28, G - 118), C.clay, 0.65);
  const tip = P([[x, 118], [x + w / 2, 52], [x + w, 118]]); blank(tip); wash(tip, C.sand, 0.85); dab(P([[x + w / 2 - 6, 70], [x + w / 2, 52], [x + w / 2 + 6, 70]]), C.ink, 1); line([[x, 118], [x + w / 2, 52], [x + w, 118]]);
  line([[x, 118], [x + 8, 124], [x + 16, 117], [x + 24, 124], [x + 32, 117], [x + w, 119]], 0.9); box(x, 118, w, G - 118); line([[x + w * 0.36, 120], [x + w * 0.36, G - 40]], 0.8, 0.6); line([[x + w * 0.72, 120], [x + w * 0.72, G - 40]], 0.8, 0.6);
  for (let yy = 142; yy < 270; yy += 27) archWin(x + 17, yy, 12, 17, yy % 2 ? C.paper : C.mist);
  dab(R(x - 2, 284, w + 4, 14), C.sage, 0.9); box(x - 2, 284, w + 4, 14); line([[x - 2, 291], [x + w + 2, 291]], 0.6); dab(R(x - 1, 298, w + 2, G - 298), C.rose, 0.9); box(x - 1, 298, w + 2, G - 298); archWin(x + 14, 306, 16, 26, C.red);
}
function giftHall(x) { // the big present in the middle, with the shop's name over the door
  const w = 300, top = 176, b = R(x, top, w, G - top); blank(b); wash(b, C.red, 0.74); box(x, top, w, G - top, 1.3); hatch(R(x + w - 66, top, 66, G - top), [x + w - 66, top, 66, G - top], 6, 0.5, 0.36);
  inside(b, () => { for (let yy = top + 16; yy < G; yy += 27) for (let xx = x + 14 + (yy % 2 ? 0 : 16); xx < x + w; xx += 32) if (Math.abs(xx - x - w / 2) > 40) { dab(E(xx, yy, 5, 5, 180, 360), C.rose, 0.9); } });
  const rib = R(x + w / 2 - 27, top, 54, G - top); blank(rib); wash(rib, C.gold, 0.95); line([[x + w / 2 - 27, top], [x + w / 2 - 27, G]]); line([[x + w / 2 + 27, top], [x + w / 2 + 27, G]]);
  [x + 20, x + 66, x + w - 88, x + w - 42].forEach((a, i) => { blank(archWinPath(a, 250, 24, 40)); archWin(a, 250, 24, 40, i % 2 ? C.pale : C.mist); line([[a + 12, 252], [a + 12, 290]], 0.7, 0.7); line([[a, 270], [a + 24, 270]], 0.7, 0.7); line([[a - 3, 291], [a + 27, 291]], 1.5); });
  const lid = R(x - 13, 146, w + 26, 32); blank(lid); wash(lid, C.red, 0.95); box(x - 13, 146, w + 26, 32, 1.3); hatch(lid, [x - 13, 146, w + 26, 32], 9, 0.4, 0.3); const lr = R(x + w / 2 - 29, 146, 58, 32); blank(lr); wash(lr, C.gold, 1); line([[x + w / 2 - 29, 146], [x + w / 2 - 29, 178]]); line([[x + w / 2 + 29, 146], [x + w / 2 + 29, 178]]);
  // the bow
  const cx = x + w / 2, loop = (s) => [[cx, 142], [cx + s * 18, 112], [cx + s * 46, 90], [cx + s * 74, 92], [cx + s * 82, 112], [cx + s * 70, 134], [cx + s * 40, 146], [cx, 146]];
  [-1, 1].forEach((s) => { const tail = [[cx, 140], [cx + s * 30, 156], [cx + s * 56, 186], [cx + s * 44, 188], [cx + s * 38, 198], [cx + s * 16, 164]]; blank(P(tail)); wash(P(tail), C.gold, 0.95); line([...tail, tail[0]], 1.1); blank(P(loop(s))); wash(P(loop(s)), C.gold, 0.95); line(loop(s), 1.3); const inner = [[cx + s * 14, 138], [cx + s * 36, 112], [cx + s * 58, 106], [cx + s * 60, 122], [cx + s * 40, 136]]; wash(P(inner), C.clay, 0.75); line([...inner, inner[0]], 0.9); line([[cx + s * 8, 136], [cx + s * 26, 116]], 0.7, 0.6); line([[cx + s * 30, 100], [cx + s * 58, 96]], 0.7, 0.5); });
  blank(E(cx, 138, 15, 14)); wash(E(cx, 138, 15, 14), C.pale, 1); curve(cx, 138, 15, 14, 0, 360, 1.3); line([[cx - 5, 130], [cx - 3, 146]], 0.7, 0.6); line([[cx + 5, 130], [cx + 4, 146]], 0.7, 0.6);
  // name board
  const s = 0.236, bw = 196, bh = 66, by = 184; blank(R(cx - bw / 2, by, bw, bh)); wash(R(cx - bw / 2, by, bw, bh), C.sand, 0.32); box(cx - bw / 2, by, bw, bh, 1.4); box(cx - bw / 2 + 4, by + 4, bw - 8, bh - 8, 0.7, 0.6); put(`<g transform="translate(${cx - (700 * s) / 2} ${by + 5})"><path d="${word}" fill="${C.ink}" fill-rule="evenodd" transform="scale(${s})" class="f"/></g>`); dab(E(cx - (700 * s) / 2 + 672 * s, by + 5 + 204.8 * s, 6), C.green, 1);
  [-1, 1].forEach((k) => { line([[cx + k * 80, 178], [cx + k * 80, by]], 1.3); });
  // door
  const door = archWinPath(cx - 22, 264, 44, G - 264); blank(door); dab(door, C.green, 0.9); archWin(cx - 22, 264, 44, G - 264); line([[cx, 266], [cx, G]], 1); [[-5], [5]].forEach(([k]) => dab(E(cx + k, 304, 1.8), C.gold, 1)); line([[cx - 17, 284], [cx - 5, 284], [cx - 5, 324], [cx - 17, 324], [cx - 17, 284]], 0.7, 0.7, C.paper); line([[cx + 5, 284], [cx + 17, 284], [cx + 17, 324], [cx + 5, 324], [cx + 5, 284]], 0.7, 0.7, C.paper);
  [[x + 14, G], [x + w - 14, G]].forEach(([a, b2]) => { pot(a, b2, 20, 20, C.gold); for (let i = 0; i < 5; i++) wash(E(a + j(8), b2 - 32 + j(6), 7), C.green, 0.6); curve(a, b2 - 32, 13, 11, 0, 360, 0.8, 0.6); });
}
function archWinPath(x, y, w, h) { const r = w / 2; return P([[x, y + h], ...Array.from({ length: 13 }, (_, i) => [x + r - r * Math.cos((Math.PI * i) / 12), y + r - r * Math.sin((Math.PI * i) / 12)]), [x + w, y + h]]); }
const portrait = (x, y, w, h, frame, bg, top) => { blank(R(x, y, w, h)); dab(R(x, y, w, h), frame, 0.95); box(x, y, w, h, 1.1); blank(R(x + 4, y + 4, w - 8, h - 8)); dab(R(x + 4, y + 4, w - 8, h - 8), bg, 0.6); box(x + 4, y + 4, w - 8, h - 8, 0.7); const cx = x + w / 2; inside(R(x + 4, y + 4, w - 8, h - 8), () => { dab(E(cx, y + h * 0.98, w * 0.3, h * 0.34, 180, 360), top, 1); dab(E(cx, y + h * 0.42, w * 0.18), C.ink, 1); dab(E(cx + 1, y + h * 0.46, w * 0.13), pick(skins), 1); }); };
function painter(x) { // a studio with a slanting roof and pictures hung outside
  const w = 160, wall = P([[x, 190], [x + w, 214], [x + w, G], [x, G]]), roof = P([[x - 8, 192], [x + 26, 136], [x + w + 12, 176], [x + w + 8, 218]]); blank(wall); blank(roof); wash(wall, C.pale, 0.32); wash(roof, C.red, 0.72); pgon([[x - 8, 192], [x + 26, 136], [x + w + 12, 176], [x + w + 8, 218]]); hatch(roof, [x - 8, 136, w + 20, 82], 8, 0.4, 0.42);
  const sky = P([[x + 48, 178], [x + 64, 154], [x + 112, 167], [x + 102, 190]]); blank(sky); dab(sky, C.mist, 1); pgon([[x + 48, 178], [x + 64, 154], [x + 112, 167], [x + 102, 190]], 1); line([[x + 75, 184], [x + 88, 160]], 0.7);
  line([[x, 192], [x, G]]); line([[x + w, 216], [x + w, G]]); line([[x, G], [x + w, G]]);
  portrait(x + 14, 212, 36, 44, C.green, C.pale, C.red); portrait(x + 60, 222, 28, 34, C.gold, C.sage, C.green); portrait(x + 98, 228, 40, 32, C.red, C.sand, C.gold); archWin(x + 16, 274, 34, G - 274, C.green); win(x + 68, 278, 34, 32, C.mist); line([[x + 64, 312], [x + 106, 312]], 1.5); [70, 80, 90, 100].forEach((a, i) => flower(x + a, 307 - (i % 2) * 3, 3, i % 2 ? C.red : C.rose));
}
function jeweller(x) { // a round-topped shop with a ring on the roof
  const w = 112, d = R(x, 196, w, G - 196); blank(d); wash(d, C.sage, 0.62); box(x, 196, w, G - 196); hatch(R(x, 196, 26, G - 196), [x, 196, 26, G - 196], 5, 0.4, 0.34);
  const dm = E(x + w / 2, 196, 46, 40, 180, 360); blank(dm); wash(dm, C.green, 0.85); curve(x + w / 2, 196, 46, 40, 180, 360, 1.2); [0.3, 0.6].forEach((k) => curve(x + w / 2, 196, 46 * k, 40, 180, 360, 0.7, 0.5)); box(x - 5, 192, w + 10, 8);
  const cx = x + w / 2; curve(cx, 134, 17, 17, 0, 360, 3.4, 0.95, C.gold); curve(cx, 134, 20, 20, 0, 360, 0.9); curve(cx, 134, 14, 14, 0, 360, 0.9); const gem = [[cx - 12, 108], [cx - 7, 101], [cx + 7, 101], [cx + 12, 108], [cx, 120]]; blank(P(gem)); dab(P(gem), C.red, 0.9); line([...gem, gem[0]], 1.1); line([[cx - 12, 108], [cx + 12, 108]], 0.7); line([[cx - 4, 108], [cx, 119], [cx + 4, 108]], 0.7);
  const show = R(x + 12, 236, w - 24, 50); blank(show); wash(show, C.pale, 0.5); awning(x + 4, 218, w - 8, 14, [C.gold, C.paper], 7); box(x + 12, 238, w - 24, 48);
  [[x + 28, C.red], [x + 56, C.green], [x + 84, C.red]].forEach(([a, c]) => { curve(a, 246, 9, 18, 0, 180, 0.9, 0.9, C.gold); curve(a, 246, 9, 18, 0, 180, 0.6, 0.6); dab(E(a, 268, 4.6), c, 0.95); curve(a, 268, 4.6, 4.6, 0, 360, 1); });
  archWin(x + 42, 296, 28, G - 296, C.red); [x + 14, x + 84].forEach((a) => win(a, 298, 16, 20, C.paper));
}
function spool(x) { // the embroiderer: a house like a reel of thread, with its needle
  const w = 82, t = R(x + 10, 178, w - 20, 128); blank(t); wash(t, C.red, 0.86); box(x + 10, 178, w - 20, 128); inside(t, () => { for (let yy = 182; yy < 306; yy += 5) line([[x + 10, yy], [x + w - 10, yy + 3]], 0.8, 0.5); });
  [[166, 13], [305, G - 305]].forEach(([y, h]) => { const d = R(x, y, w, h); blank(d); wash(d, C.sand, 1); wash(d, C.brown, 0.3); box(x, y, w, h, 1.2); line([[x + 4, y + h * 0.5], [x + w - 6, y + h * 0.5]], 0.6, 0.5); }); const tp = E(x + w / 2, 166, w / 2, 9, 180, 360); blank(tp); wash(tp, C.sand, 0.9); curve(x + w / 2, 166, w / 2, 9, 180, 360, 1.1);
  [[x + 20, 196], [x + 47, 196], [x + 20, 230], [x + 47, 230]].forEach(([a, b], i) => { blank(archWinPath(a, b, 16, 22)); archWin(a, b, 16, 22, i % 3 ? C.pale : C.mist); }); blank(archWinPath(x + 28, 268, 26, 38)); archWin(x + 28, 268, 26, 38, C.green);
  // needle and thread
  line([[x + w + 30, 92], [x + w + 12, G - 2]], 3, 0.95); line([[x + w + 30, 92], [x + w + 12, G - 2]], 1.4, 1, "#e9eae4"); curve(x + w + 29.5, 98, 3, 9, 0, 360, 1.2); const th = Array.from({ length: 24 }, (_, i) => { const k = i / 23; return [x + w - 12 + 42 * k, 200 - 118 * Math.sin(k * 1.62) + 14 * Math.sin(k * 9)]; }); line(th, 1.6, 0.95, C.red);
}
function glasshouse(x) {
  const w = 150, r = w / 2, d = P([[x, G], [x, 262], ...Array.from({ length: 17 }, (_, i) => [x + r - r * Math.cos((Math.PI * i) / 16), 262 - 66 * Math.sin((Math.PI * i) / 16)]), [x + w, G]]); blank(d); wash(d, C.mist, 0.85);
  [[24, 34, C.green], [56, 52, C.sage], [92, 44, C.green], [126, 32, C.sage]].forEach(([a, h, c]) => { for (let i = 0; i < 6; i++) wash(E(x + a + j(10), G - h + j(14), 10 + rnd() * 5), c, 0.55); line([[x + a, G], [x + a + 2, G - h - 12]], 0.9, 0.7); for (let i = -2; i < 3; i++) line([[x + a, G - h * 0.6], [x + a + i * 9, G - h - 10 + Math.abs(i) * 7]], 0.8, 0.6); }); [[40, C.red], [78, C.gold], [112, C.rose]].forEach(([a, c]) => flower(x + a, G - 24, 5, c)); [18, 62, 104, 134].forEach((a, i) => pot(x + a, G, 17, 15, i % 2 ? C.clay : C.gold));
  curve(x + r, 262, r, 66, 180, 360, 1.3); line([[x, 262], [x, G]], 1.3); line([[x + w, 262], [x + w, G]], 1.3); line([[x, 262], [x + w, 262]], 1.1); [0.34, 0.68].forEach((k) => curve(x + r, 262, r * k, 66, 180, 360, 0.8, 0.65)); [25, 50, 75, 100, 125].forEach((a) => line([[x + a, 262], [x + a, G]], 0.7, 0.5)); curve(x + r, 262, r * 0.86, 34, 192, 348, 0.7, 0.5); curve(x + r, 191, 4, 5, 0, 360, 1); wash(E(x + r, 191, 4, 5), C.gold, 1);
}

const bunting = (x1, y1, x2, y2, sag, n) => { const at = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)]; line(Array.from({ length: 15 }, (_, i) => at(i / 14)), 0.9, 0.8); for (let i = 0; i < n; i++) { const [a, b] = at((i + 0.8) / (n + 0.6)), c = [C.red, C.gold, C.green, C.rose][i % 4]; dab(P([[a - 6, b], [a + 6, b], [a, b + 13]]), c, 0.95); line([[a - 6, b], [a, b + 13], [a + 6, b]], 0.9, 0.8); } };
const lamp = (x, y = G + 6) => { line([[x, y], [x, y - 150]], 1.9); line([[x + 2.5, y], [x + 2, y - 148]], 0.8, 0.6); line([[x - 9, y], [x + 11, y]], 1.3); line([[x, y - 144], [x + 15, y - 150], [x + 17, y - 140]], 1.1); wash(E(x + 17, y - 132, 7, 8), C.gold, 0.9); curve(x + 17, y - 132, 6, 7, 0, 360, 1); };

function near() {
  tree(18, G + 2, 26); tree(1586, G + 2, 27); tree(262, G, 17, C.sage);
  weaver(62); potter(284); pencilTower(478); tree(552, G, 21); giftHall(592); tree(922, G, 20); painter(956); jeweller(1140); spool(1282); glasshouse(1420);
  bunting(236, 176, 482, 170, 14, 9); bunting(520, 150, 584, 160, 7, 2); bunting(906, 162, 984, 158, 8, 3); bunting(1118, 190, 1150, 194, 2, 1); bunting(1376, 176, 1600, 168, 18, 8);
  // the street
  wash(P([[0, G + 2], [1600, G + 2], [1600, 412], [0, 412]]), C.sand, 0.5, "sky", 0); line([[0, G + 1], [400, G + 2], [800, G], [1200, G + 2], [1600, G + 1]], 1.5); line([[0, G + 6], [500, G + 7], [1100, G + 5], [1600, G + 7]], 0.8, 0.55);
  for (let i = 0; i < 70; i++) { const x = rnd() * 1600, y = G + 14 + rnd() * 62; line([[x, y], [x + 8 + rnd() * 20, y - 1]], 0.6, 0.28); } for (let i = 0; i < 22; i++) wash(E(rnd() * 1600, G + 18 + rnd() * 56, 12 + rnd() * 18, 3), pick([C.rose, C.sage, C.gold]), 0.22, "sky", 0);
  lamp(272); lamp(574); lamp(934); lamp(1394);
  // the makers, larger than the people passing
  // potter at the wheel
  person(404, 392, { sit: true, top: C.gold, hair: "turban", s: 1.5 }); line([[424, 392], [452, 392]], 1.6); curve(440, 361, 20, 5, 0, 360, 1.3); dab(E(440, 361, 20, 5), C.brown, 0.75); line([[434, 366], [430, 392]], 1.4); line([[446, 366], [450, 392]], 1.4); curve(440, 388, 17, 4, 0, 360, 1); pot(440, 360, 25, 25, C.clay); pot(476, 394, 22, 22, C.red); pot(498, 395, 24, 16, C.gold);
  // weaver at a loom out on the street
  { const x = 96; person(x, 392, { sit: true, top: C.red, hair: "bun", s: 1.5 }); const d = R(x + 26, 340, 62, 34); blank(d); dab(d, C.gold, 0.9); inside(d, () => { for (let yy = 344; yy < 374; yy += 8) { line(Array.from({ length: 14 }, (_, i) => [x + 26 + i * 5, yy + (i % 2 ? 5 : 0)]), 1.6, 0.95, yy % 16 < 8 ? C.red : C.green); } }); box(x + 26, 340, 62, 34, 1.1); line([[x + 22, 322], [x + 92, 322]], 1.8); line([[x + 24, 318], [x + 20, 394]], 1.8); line([[x + 90, 318], [x + 94, 394]], 1.8); line([[x + 22, 376], [x + 92, 376]], 1.4); for (let i = 0; i < 13; i++) line([[x + 28 + i * 4.8, 323], [x + 28 + i * 4.8, 340]], 0.6, 0.75); [[x + 104, C.red], [x + 117, C.green], [x + 110, C.gold]].forEach(([a, c], i) => { const y = i === 2 ? 379 : 389; blank(E(a, y, 6.5)); dab(E(a, y, 6.5), c, 1); curve(a, y, 6.5, 6.5, 0, 360, 1); curve(a, y, 4, 6, 40, 200, 0.6, 0.7); }); }
  // painter at the easel
  person(988, 392, { top: C.green, wear: "kurta", hair: "short", arms: "up", s: 1.45 }); line([[1032, 312], [1016, 394]], 1.6); line([[1034, 312], [1058, 394]], 1.6); line([[1033, 320], [1037, 388]], 1.1); portrait(1010, 312, 48, 54, C.gold, C.sage, C.red); line([[1006, 368], [1062, 368]], 2); [[1072, C.red], [1083, C.gold], [1094, C.green]].forEach(([a, c]) => { blank(R(a - 4, 381, 9, 12)); box(a - 4, 381, 9, 12, 0.9); dab(R(a - 4, 381, 9, 12), c, 1); });
  // jeweller at a bench
  { const x = 1176; person(x, 392, { sit: true, top: C.red, hair: "short", wear: "kurta", s: 1.5 }); blank(R(x + 14, 362, 66, 9)); dab(R(x + 14, 362, 66, 9), C.brown, 0.75); box(x + 14, 362, 66, 9, 1.1); line([[x + 20, 371], [x + 18, 394]], 1.5); line([[x + 75, 371], [x + 77, 394]], 1.5); curve(x + 30, 354, 6, 6, 0, 360, 2.4, 1, C.gold); curve(x + 30, 354, 7.5, 7.5, 0, 360, 0.7); dab(P([[x + 25, 346], [x + 35, 346], [x + 30, 351]]), C.red, 1); line([[x + 50, 362], [x + 50, 334], [x + 38, 327]], 1.4); dab(E(x + 36, 330, 8, 5), C.green, 1); curve(x + 36, 330, 8, 5, 0, 360, 1); [[56, C.red], [64, C.gold], [72, C.green]].forEach(([a, c]) => { dab(E(x + a, 358, 3.4), c, 1); curve(x + a, 358, 3.4, 3.4, 0, 360, 0.8); }); }
  // embroiderer with a hoop
  person(1322, 392, { sit: true, top: C.green, hair: "long", s: 1.5 }); blank(E(1352, 352, 19)); dab(E(1352, 352, 19), C.paper, 1); curve(1352, 352, 19, 19, 0, 360, 2.6, 0.95, C.gold); curve(1352, 352, 20.5, 20.5, 0, 360, 0.9); flower(1352, 347, 5, C.red); line([[1352, 353], [1351, 366]], 1.3, 0.9, C.green); dab(E(1346, 359, 4, 2), C.green, 1); dab(E(1357, 361, 4, 2), C.green, 1); line([[1364, 344], [1374, 330], [1379, 346], [1372, 362]], 1.1, 0.95, C.red);
  // flower seller
  { const x = 1496; line([[x, 392], [x, 298]], 1.7); const um = P([[x - 50, 316], [x - 28, 294], [x, 285], [x + 28, 294], [x + 50, 316]]); blank(um); [[-50, -25], [0, 25]].forEach(([a, b]) => dab(P([[x + a, 316], [x, 285], [x + b, 316]]), C.red, 0.95)); [[-25, 0], [25, 50]].forEach(([a, b]) => dab(P([[x + a, 316], [x, 285], [x + b, 316]]), C.pale, 0.95)); line([[x - 50, 316], [x - 28, 295], [x, 285], [x + 28, 295], [x + 50, 316]], 1.2); [-50, -25, 0, 25].forEach((a) => curve(x + a + 12.5, 316, 12.5, 4, 0, 180, 1)); [-25, 25].forEach((a) => line([[x, 285], [x + a, 316]], 0.8, 0.7));
    blank(R(x - 42, 360, 84, 16)); dab(R(x - 42, 360, 84, 16), C.green, 0.9); box(x - 42, 360, 84, 16, 1.2); line([[x - 36, 376], [x - 38, 394]], 1.4); line([[x + 36, 376], [x + 38, 394]], 1.4); for (let i = 0; i < 9; i++) { const a = x - 36 + i * 9; line([[a, 360], [a + j(2), 350]], 0.8, 0.8, C.green); flower(a, 347 - (i % 3) * 4, 4, [C.red, C.gold, C.rose, C.paper][i % 4]); } person(x + 64, 392, { top: C.gold, low: C.red, wear: "sari", hair: "bun", dir: -1, s: 1.45 }); }
  // passers-by
  const folk = [[34, 386, { top: C.gold, low: C.red, wear: "sari", hair: "bun", carry: holding(C.green, C.pale) }], [248, 382, { top: C.rose, wear: "kurta", hair: "long", dir: -1, carry: holding(C.gold, C.red) }], [306, 384, { top: C.green, low: C.gold, wear: "sari", hair: "bun", arms: "down", carry: bagIn(C.gold) }], [336, 386, { top: C.red, s: 0.74, arms: "up", carry: balloon(C.gold) }],
    [604, 384, { top: C.red, wear: "kurta", carry: stack }], [664, 388, { top: C.gold, low: C.green, wear: "sari", hair: "bun", dir: -1, carry: holding(C.red, C.gold, 13) }], [806, 386, { top: C.green, wear: "kurta", hair: "turban", carry: holding(C.gold, C.red, 18) }], [846, 386, { top: C.rose, low: C.red, wear: "sari", hair: "long", dir: -1 }], [906, 384, { top: C.gold, dir: -1, carry: holding(C.green, C.red) }], [930, 388, { top: C.red, s: 0.72, dir: -1, arms: "up", carry: balloon(C.red) }],
    [1128, 384, { top: C.gold, carry: bagIn(C.red), arms: "down", dir: -1 }], [1284, 384, { top: C.sage, low: C.red, wear: "sari", hair: "bun", carry: holding(C.red, C.gold) }], [1410, 386, { top: C.red, dir: -1, wear: "kurta", carry: stack }]];
  folk.forEach(([x, y, o]) => { wash(E(x + 6, y, 13, 2.5), C.brown, 0.35, "sky", 0); person(x, y, { s: 1.05, ...o }); });
  // a dog, watching the potter
  put(`<g transform="translate(18 6)">`);
  const dog = P([[508, 372], [530, 371], [534, 364], [543, 363], [546, 369], [538, 374], [534, 382], [508, 382]]); 
  blank(dog); dab(dog, C.clay, 0.8); line([[508, 372], [530, 371], [534, 363], [543, 363], [546, 369], [538, 374], [534, 381], [508, 381], [508, 372]], 1.1); [511, 516, 528, 533].forEach((a) => line([[a, 381], [a, 389]], 1.2)); line([[508, 373], [500, 364]], 1.3); put(`<circle cx="541" cy="367" r=".8" fill="${C.ink}"/>`); dab(E(535, 366, 2.5, 4), C.brown, 1); put("</g>");
}

// things that move on their own, each a picture of its own
function cart() { // 0,0 to 150,84
  curve(38, 66, 16, 16, 0, 360, 1.5); curve(38, 66, 3, 3); for (let i = 0; i < 6; i++) line([[38, 66], [38 + 15 * Math.cos(i * 1.047), 66 + 15 * Math.sin(i * 1.047)]], 0.8, 0.8); 
  const bed = P([[8, 40], [84, 40], [78, 58], [14, 58]]); blank(bed); dab(bed, C.green, 0.9); pgon([[8, 40], [84, 40], [78, 58], [14, 58]], 1.2); line([[84, 44], [113, 57]], 1.7); line([[72, 58], [74, 80]], 1.4); line([[12, 49], [80, 49]], 0.7, 0.8, C.pale);
  gift(12, 22, 22, 18, C.red, C.gold); gift(36, 14, 26, 26, C.gold, C.red); gift(64, 25, 17, 15, C.rose, C.green); gift(17, 7, 16, 13, C.green, C.pale); person(124, 82, { top: C.red, wear: "kurta", hair: "turban", arms: "down", s: 1.1 });
}
function cycle() { // 0,0 to 110,84
  [[24, 64], [84, 64]].forEach(([a, b]) => { curve(a, b, 17, 17, 0, 360, 1.5); for (let i = 0; i < 8; i++) line([[a, b], [a + 16 * Math.cos(i * 0.785), b + 16 * Math.sin(i * 0.785)]], 0.5, 0.5); });
  line([[24, 64], [44, 42], [72, 42], [52, 64], [24, 64]], 1.5, 0.95, C.red); line([[44, 42], [52, 64]], 1.5, 0.95, C.red); line([[84, 64], [72, 34], [79, 31]], 1.6); line([[38, 40], [49, 40]], 2.4); box(6, 38, 26, 3, 1); gift(9, 20, 20, 17, C.gold, C.red);
  const d = P([[42, 16], [54, 14], [54, 38], [40, 38]]); blank(d); dab(d, C.green, 0.95); pgon([[42, 16], [54, 14], [54, 38], [40, 38]], 1.1); line([[50, 18], [62, 28], [78, 31]], 1.5); line([[46, 38], [60, 48], [53, 66], [58, 66]], 1.7); line([[44, 38], [55, 52], [48, 62]], 1.3); blank(E(51, 7, 5.6)); dab(E(51, 7, 5.6), skins[0], 0.95); curve(51, 7, 5.6, 5.8); dab(E(50, 5, 6.2, 4.8, 175, 365), C.ink, 1); put(`<circle cx="54" cy="7" r=".8" fill="${C.ink}"/>`);
}

// the bird, in three pictures so its wings can beat. All share one 100 by 80 frame.
const feather = (pts, c, o = 0.95) => { blank(P(pts)); dab(P(pts), c, o); line([...pts, pts[0]], 1.3); };
function birdBody() {
  feather([[30, 42], [6, 34], [2, 42], [8, 45], [4, 51], [12, 52], [32, 52]], C.red); line([[28, 45], [8, 40]], 0.8, 0.7); line([[28, 49], [9, 49]], 0.8, 0.7);
  const b = E(48, 45, 24, 17); blank(b); dab(b, C.red, 1); const h = E(68, 30, 13); blank(h); dab(h, C.red, 1); dab(E(54, 52, 15, 8), C.pale, 0.95); curve(48, 45, 24, 17, -20, 215, 1.4); curve(68, 30, 13, 13, 165, 420, 1.4);
  dab(E(72, 34, 4), C.rose, 0.9); blank(E(71, 27, 3.6)); curve(71, 27, 3.6, 3.6, 0, 360, 0.9); put(`<circle cx="72" cy="27" r="1.9" fill="${C.ink}"/>`); feather([[80, 27], [92, 31], [80, 35]], C.gold, 1);
  line([[88, 33], [87, 41], [89, 46]], 1); feather([[84, 50], [89, 45], [94, 50], [94, 65], [84, 65]], C.pale, 1); dab(P([[89, 62], [85.5, 57], [87.5, 54.5], [89, 56.5], [90.5, 54.5], [92.5, 57]]), C.red, 1);
}
function birdRest() { feather([[56, 38], [46, 32], [32, 36], [16, 50], [30, 54], [46, 53], [55, 47]], C.green, 1); line([[50, 40], [40, 45], [24, 49]], 0.9, 0.7, C.paper); line([[52, 44], [42, 49], [31, 51]], 0.9, 0.7, C.paper); line([[44, 61], [43, 74], [38, 75]], 1.6); line([[43, 74], [49, 75]], 1.3); line([[53, 60], [54, 74], [49, 75]], 1.6); line([[54, 74], [60, 75]], 1.3); }
function birdWing() { feather([[58, 42], [54, 26], [42, 8], [34, 2], [34, 10], [25, 6], [27, 15], [18, 14], [24, 24], [20, 28], [32, 38], [40, 44]], C.green, 1); line([[50, 36], [36, 12]], 1, 0.8, C.paper); line([[46, 38], [28, 18]], 1, 0.8, C.paper); line([[42, 40], [26, 28]], 1, 0.8, C.paper); }

// ---------- the paint box ----------
const noise = (n, f, oct, s, extra = "") => `<feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${oct}" seed="${s}" result="${n}"/>${extra}`;
const brush = (id, wob, edge, cloud, blot) => `<filter id="${id}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
 ${noise("rough", 0.045, 4, 3)}<feDisplacementMap in="SourceGraphic" in2="rough" scale="${wob}" xChannelSelector="R" yChannelSelector="G" result="shape"/>
 <feMorphology in="shape" operator="erode" radius="${edge * 0.6}" result="er"/><feGaussianBlur in="er" stdDeviation="${edge}" result="core"/><feComposite in="shape" in2="core" operator="out" result="rim"/><feColorMatrix in="rim" values=".8 0 0 0 0 0 .8 0 0 0 0 0 .8 0 0 0 0 0 .6 0" result="rim2"/>
 ${noise("cloud", cloud, 4, 11)}<feColorMatrix in="cloud" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${blot} 0 0 0 ${(1.02 - blot * 0.5).toFixed(2)}" result="mask"/><feComposite in="shape" in2="mask" operator="in" result="body"/>
 ${noise("fine", 0.55, 2, 5)}<feColorMatrix in="fine" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.2 0 0 -.12" result="tooth"/><feMerge result="all"><feMergeNode in="body"/><feMergeNode in="rim2"/></feMerge><feComposite in="all" in2="tooth" operator="in"/></filter>`;
const page = (body, w, h) => `<!DOCTYPE html><body style="margin:0;background:none"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block"><defs>
 ${brush("wash", 5, 1.5, 0.028, 1.9)}${brush("dab", 1.8, 0.8, 0.07, 1.3)}${brush("sky", 26, 3, 0.011, 2.4)}
 <filter id="pen" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3.4 0 -.55" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
 </defs><style>.i{fill:none;stroke-linecap:round;stroke-linejoin:round}</style>${body}</svg></body>`;

const pictures = [["far", far, 1600, 412, 3, 55, [1600]], ["street", near, 1600, 412, 5, 72, [3200, 2000]], ["cart", cart, 150, 86, 9, 82, [300]], ["cycle", cycle, 110, 86, 12, 82, [220]], ["bird-body", birdBody, 100, 80, 21, 86, [200]], ["bird-rest", birdRest, 100, 80, 22, 86, [200]], ["bird-wing", birdWing, 100, 80, 23, 86, [200]]];
await paint(pictures.map(([name, draw, w, h, start, quality, widths]) => { out = []; seed = start; draw(); return { name, html: page(out.join(""), w, h), w, h, quality, widths }; }));
