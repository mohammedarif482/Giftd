"use client";
import { useEffect, useRef, useState } from "react";
import { art } from "@/lib/data";

/** Sits on the gift shop's roof. Takes off when the page reaches its very end, and comes back once it is scrolled up again. */
export function FooterBird() {
  const bird = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<"" | "away" | "back">("");
  useEffect(() => {
    // The bar with the last line: all of it in view means the end of the page, none of it means the reader has gone back up
    const seen = new IntersectionObserver(([e]) => setFlight((now) => (e.intersectionRatio > 0.97 ? "away" : !e.isIntersecting && now === "away" ? "back" : now)), { threshold: [0, 0.98, 1] });
    const last = bird.current?.closest("footer")?.querySelector(".foot-bar");
    if (last) seen.observe(last);
    return () => seen.disconnect();
  }, []);
  const part = (name: string) => <img className={name} src={art(name)} width={100} height={80} alt="" />;
  return (
    <div ref={bird} className="bird" data-flight={flight} onAnimationEnd={(e) => e.animationName === "bird-back-x" && setFlight("")}>
      <div className="bird-lift"><div className="bird-tilt">{part("bird-body")}{part("bird-rest")}{part("bird-wing")}</div></div>
    </div>
  );
}
