"use client";
import { useEffect, useState } from "react";

// Every idea here should return results from findPieces.
const ideas = ["wedding sneakers", "a family portrait", "woven panels", "pressed flowers"];

/** The search field in the header and the hero. While it is empty and unused, ideas slide past after "Search for", each in the next logo colour. */
export function SearchInput({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTurn((n) => n + 1), 2800);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="q-field">
      <input type="text" aria-label="Search pieces and makers" placeholder="Search pieces and makers" value={value} onChange={(e) => onChange(e.target.value)} enterKeyHint="search" />
      <span className="q-idea" aria-hidden="true">Search for <span>
        {turn > 0 && <b key={turn - 1} data-ink={(turn - 1) % 3} className="gone">{ideas[(turn - 1) % ideas.length]}</b>}
        <b key={turn} data-ink={turn % 3} className={turn ? "come" : undefined}>{ideas[turn % ideas.length]}</b>
      </span></span>
    </span>
  );
}
