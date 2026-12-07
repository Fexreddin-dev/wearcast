"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { itemSet, lookSet, sceneSet } from "@/lib/store/img";
import { frameSrc } from "@/lib/store/live";

export interface Slide { id: string; img: string; scene: string | null; label: string; price: string; href: string; live?: number; pieces?: { img: string; k: string }[] }

/* 7 Dec signature: when the run moves on, each piece of the new set lifts off the flat-lay and flies onto the body
   (stage percentages: x of the width, y of the height). Start = where the piece lies on the table, end = where it sits
   on the standing model (the model column is the left 34%). */
const FROM: Record<string, [number, number]> = { outer: [58, 30], top: [60, 32], dress: [64, 40], bottom: [80, 56], shoes: [52, 86] };
const TO: Record<string, [number, number, number]> = { outer: [17, 33, 0.5], top: [17, 31, 0.48], dress: [17, 45, 0.6], bottom: [17, 66, 0.55], shoes: [17, 93, 0.42] };
const W: Record<string, number> = { outer: 27, top: 25, dress: 24, bottom: 21, shoes: 17 };
const ORDER = ["bottom", "dress", "top", "outer", "shoes"];

const STEP = 70; // ms per frame: well under a second for a pose change


/** Home showcase: a look on our model beside its set scene. The picture itself is the control: the left part goes
 *  to the previous look, the right part to the next, the middle lets the model change pose (real in-between frames,
 *  never a cross-fade). The model breathes softly. Reduced motion: no breathing, the pose switches at once. */
export default function HeroStage({ slides, open, pick, zones }: { slides: Slide[]; open: string; pick: string; zones: { prev: string; next: string; pose: string } }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [moved, setMoved] = useState(false); // the first look is shown still (it is the first paint); later looks travel in
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const [frame, setFrame] = useState<Record<string, number>>({});
  const anim = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((d: number) => { setMoved(true); setI((x) => (x + d + n) % n); }, [n]);

  // the first look gets the whole connection: neighbours and pose frames wait until the page has loaded and gone quiet
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle = 0;
    const start = () => { idle = window.setTimeout(() => setReady(true), 1200); };
    if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
    return () => { window.removeEventListener("load", start); clearTimeout(idle); };
  }, []);
  useEffect(() => {
    // mount a slide's pictures only when it is next to the current one: the phone loads one look first, not five
    if (!ready && i === 0) return; // a visitor who moves on early gets the next look at once
    const want = [i, (i + 1) % n, (i - 1 + n) % n];
    setSeen((p) => (want.every((k) => p.has(k)) ? p : new Set([...p, ...want]))); // eslint-disable-line react-hooks/set-state-in-effect -- preload the neighbours
  }, [i, n, ready]);
  useEffect(() => {
    if (hold || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // the first look stays longer, so the phone finishes its first paint before anything moves
    const w = setTimeout(() => go(1), i === 0 ? 7000 : 6500);
    return () => clearTimeout(w);
  }, [hold, n, go, i]);
  useEffect(() => () => { if (anim.current) cancelAnimationFrame(anim.current); }, []);

  // warm the frames of the current look so the first tap moves at once
  useEffect(() => {
    const s = slides[i];
    if (!s?.live || !ready) return;
    for (let k = 1; k < s.live; k++) { const im = new Image(); im.src = frameSrc(s.id, k); }
  }, [i, slides, ready]);

  function pose() {
    const s = slides[i];
    if (!s?.live || anim.current) return;
    const last = s.live - 1;
    const from = frame[s.id] ?? 0;
    const to = from >= last ? 0 : last;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setFrame((f) => ({ ...f, [s.id]: to }));
    const dir = to > from ? 1 : -1;
    let k = from;
    let prev = 0;
    const tick = (t: number) => {
      if (t - prev >= STEP) {
        prev = t;
        k += dir;
        const now = k;
        setFrame((f) => ({ ...f, [s.id]: now }));
        if (k === to) { anim.current = null; return; }
      }
      anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
  }

  const s = slides[i];
  return (
    <div className={`wc-stage${hold ? " hold" : ""}${moved ? " moved" : ""}`} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="slides" role="group" aria-roledescription="carousel" aria-label={pick}>
        {slides.map((x, k) => {
          const f = frame[x.id] ?? 0;
          return (
            <div key={x.id} className={`slide ${k === i ? "on" : ""}`} aria-hidden={k !== i}>
              {seen.has(k) && <>
                <div className="model">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.live && f > 0 ? frameSrc(x.id, f) : x.img} {...(x.live && f > 0 ? {} : lookSet(x.img))} sizes="(max-width: 640px) 30vw, 20vw" alt={k === i ? x.label : ""} width={453} height={1400} loading={k === 0 ? "eager" : "lazy"} />
                </div>
                {moved && k === i && x.pieces?.length ? (
                  <div className="fly" aria-hidden key={`fly-${i}`}>
                    {[...x.pieces].sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k)).map((p, j) => {
                      const [x0, y0] = FROM[p.k] ?? [66, 50];
                      const [x1, y1, sc] = TO[p.k] ?? [17, 50, 0.5];
                      const st = { "--x0": x0, "--y0": y0, "--x1": x1, "--y1": y1, "--sc": sc, "--w": W[p.k] ?? 22, "--d": `${j * 70}ms` } as CSSProperties;
                      // eslint-disable-next-line @next/next/no-img-element
                      return <span key={p.img + j} className="pc" style={st}><img src={p.img} {...itemSet(p.img)} alt="" width={640} height={900} decoding="async" /></span>;
                    })}
                  </div>
                ) : null}
                {x.scene ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="flat" src={x.scene} {...sceneSet(x.scene)} sizes="(max-width: 640px) 66vw, (max-width: 900px) 60vw, 36vw" alt="" width={960} height={1200} loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : undefined} />
                  </>
                ) : (
                  <span />
                )}
              </>}
            </div>
          );
        })}
        <div className="zones">
          <button type="button" className="z prev" aria-label={zones.prev} onClick={() => go(-1)} />
          {s?.live ? <button type="button" className="z pose" aria-label={zones.pose} onClick={pose} /> : <span className="z" aria-hidden />}
          <button type="button" className="z next" aria-label={zones.next} onClick={() => go(1)} />
        </div>
        {/* where you are in the run of looks: thin marks, the current one fills while it waits its turn */}
        <ol className="ticks" aria-hidden style={{ "--dur": `${i === 0 ? 7000 : 6500}ms` } as CSSProperties}>
          {slides.map((x, k) => <li key={x.id} className={k === i ? "on" : ""} />)}
        </ol>
        <p className="sr-only" aria-live="polite">{s ? `${i + 1} / ${n}: ${s.label}` : ""}</p>
      </div>
      {s && (
        <div className="tag">
          <div className="grid gap-0.5">
            <span className="text-sm font-medium">{s.label}</span>
            <span className="wc-muted text-sm">{s.price}</span>
          </div>
          <Link href={s.href} className="wc-btn sm">{open}</Link>
        </div>
      )}
    </div>
  );
}
