"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import type { Locale } from "@/i18n/config";
import { tx } from "@/lib/store/types";
import { lookSet, sceneSet, itemSet } from "@/lib/store/img";
import type { CardLook } from "./LookCard";
import { useStore } from "./state";
import { knownSizes, rememberSize } from "./sizeMemory";
import { CART_ON } from "@/lib/store/mode";
import { getShowcase } from "@/i18n/showcase";
import { Heart, SaveButton } from "./Showcase";

const UI: Record<Locale, { close: string; full: string; set: string; add: string; added: string; all: string; size: string; pick: string; model: string; flat: string; pics: string }> = {
  az: { close: "Bağla", full: "Dəstə bax", set: "Dəst qiyməti", add: "Səbətə", added: "Səbətdədir", all: "Dəsti səbətə", size: "Ölçü", pick: "Əvvəl ölçü seç", model: "Model üzərində", flat: "Dəst", pics: "Şəkillər" },
  en: { close: "Close", full: "See the look", set: "Set price", add: "Add", added: "In bag", all: "Add the set", size: "Size", pick: "Choose a size first", model: "On the model", flat: "The set", pics: "Pictures" },
  tr: { close: "Kapat", full: "Kombine bak", set: "Set fiyatı", add: "Sepete", added: "Sepette", all: "Seti sepete", size: "Beden", pick: "Önce beden seç", model: "Model üzerinde", flat: "Set", pics: "Fotoğraflar" },
};

/** where a piece sits on a standing model, as a share of the picture (dot -> small card with name and price) */
const SPOT: Record<string, [number, number]> = { outer: [37, 40], top: [52, 30], dress: [50, 42], bottom: [47, 63], shoes: [44, 94] };

/** Look card with a quick window: a plain tap opens the pieces, their prices and the set price; ctrl/middle click still
 *  opens the full page, and without script the card is an ordinary link. */
export default function QuickCard({ c, locale, eager = false, wide = false }: { c: CardLook; locale: Locale; eager?: boolean; wide?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [warm, setWarm] = useState(false); // the set picture is fetched only once a pointer comes near the card
  const dlg = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLAnchorElement>(null);
  const [peek, setPeek] = useState(false);
  // s28 (owner, 1 Dec): a plain click opens the quick window on every screen, mouse included; ctrl/middle click still
  // opens the look page in a new tab, and "See the look" inside the window goes to the page
  // cards below the first screen get their pictures once the page has loaded: on a slow phone they would otherwise
  // share the line with the first rows and push the first screen back (the box keeps its size, nothing moves)
  const [go, setGo] = useState(eager);
  useEffect(() => {
    if (go) return;
    const on = () => setGo(true);
    if (document.readyState === "complete") return on();
    window.addEventListener("load", on, { once: true });
    return () => window.removeEventListener("load", on);
  }, [go]);
  const href = `/${locale}/looks/${c.id}`;
  // touch screens have no hover: the set picture loads when the card comes near, and the card shows it while it
  // crosses the middle of the screen (the whole row turns to flat-lays together). Off for reduced motion.
  useEffect(() => {
    const el = card.current?.querySelector(".pic");
    if (!el || !c.scene || wide || !("IntersectionObserver" in window)) return;
    if (!matchMedia("(hover: none)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setWarm(true); near.disconnect(); } }, { rootMargin: "300px 0px" });
    const mid = new IntersectionObserver(([e]) => setPeek(e.isIntersecting), { rootMargin: "-42% 0px -42% 0px" });
    // only after the visitor scrolls: the first screen stays exactly as loaded (no late picture swap, no extra bytes)
    const start = () => { near.observe(el); mid.observe(el); };
    if (window.scrollY > 0) start(); else window.addEventListener("scroll", start, { once: true, passive: true });
    return () => { window.removeEventListener("scroll", start); near.disconnect(); mid.disconnect(); };
  }, [c.scene, wide]);
  const ui = UI[locale] ?? UI.en;

  useEffect(() => {
    const d = dlg.current;
    if (open && d && !d.open) d.showModal();
    // leaving the page (it may stay alive hidden in the background) must never leave the window on top
    return () => { if (d?.open) d.close(); };
  }, [open]);

  function tap(e: MouseEvent<HTMLAnchorElement>) {
    if (!c.pieces?.length || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(true);
    router.prefetch(href); // the full page is ready by the time "see the look" is pressed
  }
  function shut() {
    const d = dlg.current;
    if (!d) return setOpen(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return d.close();
    d.classList.add("out");
    window.setTimeout(() => d.close(), 220);
  }

  return (
    <>
      <Link ref={card} href={href} className={`wc-card${wide && c.scene ? " wide" : ""}`} onClick={tap} onPointerEnter={(e) => { if (e.pointerType === "mouse") setWarm(true); }} onFocus={() => setWarm(true)} aria-haspopup={c.pieces?.length ? "dialog" : undefined}>
        <div className={`pic${peek ? " peek" : ""}`}>
          {go && wide && c.scene && (
            // a wide break in the grid: the set laid flat beside the model, both always shown
            // eslint-disable-next-line @next/next/no-img-element
            <img className="w" src={c.scene} {...sceneSet(c.scene)} sizes="(max-width: 767px) 66vw, (max-width: 1199px) 44vw, 32vw" alt="" width={960} height={1200} loading="lazy" decoding="async" />
          )}
          {!wide && c.scene && warm && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="f" src={c.scene} {...sceneSet(c.scene)} sizes="25vw" alt="" width={960} height={1200} decoding="async" ref={(el) => { if (el?.complete && el.naturalWidth) el.classList.add("on"); }} onLoad={(e) => e.currentTarget.classList.add("on")} />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {go && <img className="m" src={c.img} {...lookSet(c.img)} sizes="(max-width: 767px) 29vw, (max-width: 1199px) 31vw, 23vw" alt={c.title} width={453} height={1400} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined} />}
          {c.wx && <span className="wc-wxtag pin">{c.wx}</span>}
        </div>
        {!CART_ON && <SavedMark id={c.id} />}
        <div className="row">
          <span className="t">{c.title}</span>
          <span className="t p">{c.was ? <span className="wc-deal"><s>{c.was} ₼</s>{c.price} ₼</span> : `${c.price} ₼`}</span>
        </div>
        <span className="s">{c.sub}</span>
      </Link>
      {open && (
        <dialog
          ref={dlg}
          className="wc-quick"
          aria-labelledby={`q-${c.id}`}
          onClose={() => setOpen(false)}
          onCancel={(e) => { e.preventDefault(); shut(); }}
          onClick={(e) => { if (e.target === e.currentTarget) shut(); }}
        >
          <QuickBody c={c} locale={locale} ui={ui} href={href} shut={shut} />
        </dialog>
      )}
    </>
  );
}

/** A small filled heart on a card the visitor saved (not a button: the card itself is the link). */
function SavedMark({ id }: { id: string }) {
  const { isSaved, ready } = useStore();
  return ready && isSaved(id) ? <span className="wc-savedmark" aria-hidden="true"><Heart on /></span> : null;
}

/** The window: two pictures to swipe (model, set), dots on the model for each piece, pieces with size and price. */
function QuickBody({ c, locale, ui, href, shut }: { c: CardLook; locale: Locale; ui: (typeof UI)["az"]; href: string; shut: () => void }) {
  const { addToBag, bag, toast } = useStore();
  const sc = getShowcase(locale);
  const pieces = c.pieces ?? [];
  const [size, setSize] = useState<Record<string, string>>(() => Object.fromEntries(pieces.filter((p) => p.sizes.length === 1).map((p) => [p.id, p.sizes[0]])));
  const [warn, setWarn] = useState<string | null>(null);
  useEffect(() => { setSize((x) => ({ ...knownSizes(pieces.map((p) => ({ id: p.id, kind: p.k, sizes: p.sizes }))), ...x })); }, [c.id]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sizes this device remembers, once per look
  const [slide, setSlide] = useState(0);
  const [spot, setSpot] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const slides = c.scene ? 2 : 1;
  const inBag = (id: string) => bag.some((b) => b.item === id);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const k = Math.max(0, Math.min(slides - 1, n));
    el.scrollTo({ left: k * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const on = () => setSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, []);
  // a mouse can drag the pictures like a finger
  const drag = useRef<{ x: number; l: number; moved: boolean } | null>(null);
  const moved = useRef(false);
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, l: track.current.scrollLeft, moved: false };
    moved.current = false;
    track.current.classList.add("drag");
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current, el = track.current;
    if (!d || !el) return;
    if (Math.abs(e.clientX - d.x) > 4) { d.moved = true; moved.current = true; }
    el.scrollLeft = d.l - (e.clientX - d.x);
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current, el = track.current;
    drag.current = null;
    if (!d || !el) return;
    el.classList.remove("drag");
    const dx = e.clientX - d.x;
    const from = Math.round(d.l / Math.max(1, el.clientWidth));
    go(Math.abs(dx) > el.clientWidth * 0.12 ? from + (dx < 0 ? 1 : -1) : from);
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") { e.preventDefault(); go(slide + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(slide - 1); }
  }
  function add(ids: string[]) {
    const miss = ids.find((id) => !size[id] && !inBag(id));
    if (miss) { setWarn(miss); document.getElementById(`qs-${c.id}-${miss}`)?.focus(); return; }
    setWarn(null);
    ids.forEach((id) => { if (!inBag(id)) addToBag({ item: id, size: size[id], qty: 1, look: c.id }); });
    toast(ui.added);
  }
  const all = pieces.length > 0 && pieces.every((p) => inBag(p.id));

  return (
    <div className="in">
      <button type="button" className="x" aria-label={ui.close} onClick={shut}>×</button>
      <div className="stage">
        <div className="track" ref={track} tabIndex={0} role="group" aria-roledescription="carousel" aria-label={ui.pics}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
          onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } }}>
          <figure className="sl m" aria-label={ui.model}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.img} alt={c.title} width={453} height={1400} draggable={false} />
            {pieces.map((p) => {
              const at = SPOT[p.k];
              if (!at || (p.k === "top" && pieces.some((q) => q.k === "outer"))) return null;
              return (
                <span key={p.id} className={`hs${spot === p.id ? " on" : ""}`} style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>
                  <button type="button" className="dot" aria-label={`${tx(p.name, locale)}, ${p.price} ₼`} aria-expanded={spot === p.id}
                    onClick={() => setSpot(spot === p.id ? null : p.id)} tabIndex={slide === 0 ? 0 : -1} />
                  <span className="tip" aria-hidden="true"><b>{tx(p.name, locale)}</b><span>{p.price} ₼</span></span>
                </span>
              );
            })}
          </figure>
          {c.scene && (
            <figure className="sl f" aria-label={ui.flat}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.scene} {...sceneSet(c.scene)} sizes="(max-width: 767px) 92vw, 440px" alt="" width={960} height={1200} draggable={false} />
            </figure>
          )}
        </div>
        {slides > 1 && (
          <div className="dots">
            {[ui.model, ui.flat].map((l, k) => (
              <button key={l} type="button" aria-current={slide === k ? "true" : undefined} aria-label={l} className={slide === k ? "on" : ""} onClick={() => go(k)} />
            ))}
          </div>
        )}
      </div>
      <div className="info">
        <h2 id={`q-${c.id}`} className="wc-h3">{c.title}</h2>
        <p className="wc-muted text-sm">{c.sub}</p>
        <ul className="pieces">
          {pieces.map((p) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} {...itemSet(p.img)} sizes="56px" alt="" width={56} height={64} loading="lazy" />
              <span className="grid gap-1.5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{tx(p.name, locale)}</span>
                  <span className="text-sm whitespace-nowrap">{p.price} ₼</span>
                </span>
                {!CART_ON ? (
                  <span className="wc-sizes-plain"><span className="sr-only">{sc.sizes}: </span>{p.sizes.map((z) => <span key={z}>{z}</span>)}</span>
                ) : (
                <span className="szs" role="group" id={`qs-${c.id}-${p.id}`} tabIndex={-1} aria-label={`${ui.size}: ${tx(p.name, locale)}`}>
                  {p.sizes.map((z) => (
                    <button key={z} type="button" className="wc-size" aria-pressed={size[p.id] === z} onClick={() => { setSize((x) => ({ ...x, [p.id]: z })); rememberSize(p.k, z); setWarn(null); }}>{z}</button>
                  ))}
                  <button type="button" className={`wc-btn ghost sm add${inBag(p.id) ? " done" : ""}`} onClick={() => add([p.id])}>
                    {inBag(p.id) ? <><span aria-hidden="true" className="ck">✓</span>{ui.added}</> : ui.add}
                  </button>
                </span>
                )}
                {warn === p.id && <span className="text-xs" role="alert">{ui.pick}</span>}
              </span>
            </li>
          ))}
        </ul>
        <div className="sum">
          <span className="text-sm">{ui.set}</span>
          <span className="font-medium">{c.was ? <span className="wc-deal"><s>{c.was} ₼</s>{c.price} ₼<span className="off">−{c.off}%</span></span> : `${c.price} ₼`}</span>
        </div>
        <div className="acts">
          {CART_ON ? (
            <button type="button" className={`wc-btn${all ? " done" : ""}`} onClick={() => add(pieces.map((p) => p.id))}>
              {all ? <><span aria-hidden="true" className="ck">✓</span>{ui.added}</> : ui.all}
            </button>
          ) : (
            <SaveButton look={{ id: c.id, shop: c.shop }} sc={sc} />
          )}
          <Link href={href} className={CART_ON ? "wc-btn ghost" : "wc-btn"}>{ui.full}</Link>
        </div>
      </div>
    </div>
  );
}
