// Paints svg pages with Chrome and saves them as webp in public/img/art. Used by draw.mjs (the footer) and hero.mjs (the hero).
// Needs Google Chrome on the machine: Chrome does the painting, sharp (which comes with Next) does the saving.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

export const root = fileURLToPath(new URL("..", import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Each picture is { name, html, w, h, quality, widths }. The first width keeps the plain name, others get it added. */
export async function paint(pictures) {
  const profile = mkdtempSync(join(tmpdir(), "giftd-art-"));
  const chrome = spawn(process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=9351", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
  let tab; for (let i = 0; i < 40 && !tab; i++) { await wait(250); try { tab = (await (await fetch("http://127.0.0.1:9351/json")).json()).find((t) => t.type === "page"); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const open = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); open.get(d.id)?.(d.result); };
  const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const dir = join(root, "public/img/art"); mkdirSync(dir, { recursive: true });
  await send("Page.enable"); await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const { frameTree } = await send("Page.getFrameTree");
  for (const { name, html, w, h, quality, widths } of pictures) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: false });
    await send("Page.setDocumentContent", { frameId: frameTree.frame.id, html }); await wait(600);
    const shot = await send("Page.captureScreenshot", { format: "png" });
    for (const width of widths) {
      const file = width !== widths[0] ? `${name}-${width}` : name;
      const info = await sharp(Buffer.from(shot.data, "base64")).resize(width).webp({ quality, alphaQuality: 70, effort: 6 }).toFile(join(dir, `${file}.webp`));
      console.log(file, info.width, "x", info.height, Math.round(info.size / 1024), "KB");
    }
  }
  ws.close(); chrome.kill(); await wait(400); rmSync(profile, { recursive: true, force: true });
}
