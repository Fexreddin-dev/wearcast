"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Brings a block in once when it enters the view: its children settle one after another, from soft focus to sharp. Content is visible without JS and with reduced motion. */
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = r.current;
    // reduced motion: content is never hidden waiting for a scroll (the hero, page and card fades stay)
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cls = "wc-reveal";
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: never hide it
    Array.from(el.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(Math.min(i, 10))));
    el.classList.add(cls);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
          // once settled the block is ordinary again (no delays left on hover effects)
          window.setTimeout(() => el.classList.remove(cls, "in"), 2200);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={r} className={className}>{children}</div>;
}
