"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { announcement } from "@/lib/announcement";
import { Icon } from "./ui";

// Remembers the words that were closed, so a new announcement shows again
const KEY = "giftd-announcement";
const words = announcement?.text ?? "";
const wasClosed = () => { try { return localStorage.getItem(KEY) === words; } catch { return false; } };
const never = () => () => {};
// Runs while the page is still loading, so a closed bar never flashes up before React starts
const hide = `try{if(localStorage.getItem(${JSON.stringify(KEY)})===${JSON.stringify(words).replace(/</g, "\\u003c")})document.getElementById("announce").hidden=true}catch{}`;

export function AnnouncementBar() {
  const before = useSyncExternalStore(never, wasClosed, () => false);
  const [closed, setClosed] = useState(false);
  if (!announcement || before || closed) return null;
  const { text, href, action } = announcement;
  const close = () => { try { localStorage.setItem(KEY, words); } catch {} setClosed(true); };
  return (
    <>
      <aside id="announce" className="announce" aria-label="Announcement" suppressHydrationWarning>
        <div className="wrap">
          <p>{text}{href && action && <> <Link href={href}>{action}</Link></>}</p>
          <button type="button" aria-label="Close announcement" onClick={close}><Icon name="close" /></button>
        </div>
      </aside>
      {/* Browsers only run it from the server's HTML. In the browser React warns about scripts unless they are plain text. */}
      <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: hide }} />
    </>
  );
}
