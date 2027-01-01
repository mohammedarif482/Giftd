import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const shim = resolve("preview/next-shim.tsx");
rmSync("preview/dist", { recursive: true, force: true });
mkdirSync("preview/dist", { recursive: true });
await build({ entryPoints: { app: "preview/main.tsx" }, bundle: true, minify: true, outdir: "preview/dist", jsx: "automatic", target: "es2022",
  alias: { "next/link": shim, "next/navigation": shim, "@": resolve(".") }, loader: { ".woff2": "file", ".woff": "empty" }, assetNames: "fonts/[name]",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_ASSET_BASE": '"."', "process.env.NEXT_PUBLIC_SUPABASE_URL": '""', "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": '""' } });
cpSync("public/img", "preview/dist/img", { recursive: true });
writeFileSync("preview/dist/index.html", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Giftd marketplace</title><meta name="claude:search" content="A working demo of Giftd, an online marketplace for handmade pieces. Shoppers search, filter by category, open maker stores, choose options, save pieces, fill a bag, place a demo order and write messages. White pages with green, red and mustard accents and large product photos."><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>`);
