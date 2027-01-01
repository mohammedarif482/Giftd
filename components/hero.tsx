"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { categories } from "@/lib/data";
import { HeroStory } from "./hero-story";
import { Highlights } from "./highlights";
import { SearchInput } from "./search-input";
import { Icon } from "./ui";

export function Hero({ category }: { category: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [within, setWithin] = useState(category);
  useEffect(() => setWithin(category), [category]);

  const submit = (words = text) => {
    const next = new URLSearchParams();
    if (words.trim()) next.set("q", words.trim());
    if (within) next.set("category", within);
    const s = next.toString();
    router.push(s ? `/?${s}` : "/", { scroll: !!words.trim() });
    // With no words to search for, the hero stays, so take the shopper down to the shelves.
    if (!words.trim()) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("shelves")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    }
  };

  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroStory>
      <div className="wrap hero-in">
        <h1 id="hero-title">Handmade gifts, straight from the <em>maker</em></h1>
        <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="hero-q">
            <Icon name="search" />
            <SearchInput value={text} onChange={setText} onSearch={submit} category={within} />
          </div>
          <label className="hero-in-cat pick">
            <select aria-label="Category" value={within} onChange={(e) => setWithin(e.target.value)}>
              <option value="">All crafts</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Icon name="down" />
          </label>
          <button type="submit" className="btn solid go">Search</button>
        </form>
      </div>
      </HeroStory>
      <div className="wrap hero-more"><Highlights /></div>
    </section>
  );
}
