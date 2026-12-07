"use client";

import { useEffect, useRef, useState } from "react";

/** A number that counts up once when it first comes into view (the final value is in the markup; reduced motion shows it at once). */
export default function CountUp({ n }: { n: number }) {
  const [v, setV] = useState(n);
  const el = useRef<HTMLSpanElement>(null);
  const ran = useRef(false);
  useEffect(() => {
    const e = el.current;
    if (!e || ran.current || n <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      io.disconnect();
      ran.current = true;
      const t0 = performance.now(), dur = 900;
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        setV(Math.round(n * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      setV(0);
      requestAnimationFrame(step);
    });
    io.observe(e);
    return () => io.disconnect();
  }, [n]);
  return <span ref={el} className="tabular-nums">{v}</span>;
}
