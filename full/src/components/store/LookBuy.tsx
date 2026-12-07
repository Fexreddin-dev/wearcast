"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { fmt, type StoreDict } from "@/i18n/store";
import { setDeal } from "@/lib/store/types";
import { useStore, type OwnItem } from "./state";
import { itemSet } from "@/lib/store/img";
import { knownSizes, rememberSize } from "./sizeMemory";
import { CART_ON } from "@/lib/store/mode";
import type { ShowcaseDict } from "@/i18n/showcase";
import { CodeBox, SaveButton, ShopLinks, type ShopInfo } from "./Showcase";

export interface BuyItem { id: string; name: string; kindLabel: string; kind: OwnItem["kind"]; price: number; sizes: string[]; img: string; warmth: number; shop: string; gender?: "m" | "f" }

/** Pieces of one look with their own price and size; the total; add all to bag; add the look to the wardrobe. */
export default function LookBuy({ look, items, t, sc, shop }: { look: { id: string; img: string; scene: string | null; shop: string; setPrice?: number }; items: BuyItem[]; t: StoreDict; sc: ShowcaseDict; shop?: ShopInfo }) {
  const { addToBag, bag, addItem, addLook, looks, toast } = useStore();
  const [size, setSize] = useState<Record<string, string>>(() => Object.fromEntries(items.filter((i) => i.sizes.length === 1).map((i) => [i.id, i.sizes[0]])));
  const [warn, setWarn] = useState(false);
  // the visitor's own sizes from earlier looks (after mount, so the first paint matches the server)
  useEffect(() => { setSize((x) => ({ ...knownSizes(items), ...x })); }, [items]); // eslint-disable-line react-hooks/set-state-in-effect -- sizes this device remembers
  const deal = setDeal(items.reduce((s, i) => s + i.price, 0), look.setPrice);
  const inBag = (id: string) => bag.some((b) => b.item === id);
  const inWardrobe = looks.some((l) => l.id === look.id);
  const locale = usePathname().split("/")[1] || "az";
  // phone: a small bar with the set price and the buy button rides at the bottom until the real buttons are in view
  const acts = useRef<HTMLDivElement>(null);
  const [actsSeen, setActsSeen] = useState(true);
  useEffect(() => {
    const el = acts.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setActsSeen(e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function add(ids: string[]) {
    const miss = ids.filter((id) => !size[id]);
    if (miss.length) {
      setWarn(true);
      document.getElementById(`sz-${miss[0]}`)?.focus();
      return;
    }
    setWarn(false);
    ids.forEach((id) => addToBag({ item: id, size: size[id], qty: 1, look: look.id }));
    toast(t.look.added);
  }
  function toWardrobe() {
    items.forEach((i) => addItem({ id: i.id, name: i.name, kind: i.kind, img: i.img, warmth: i.warmth, from: i.shop, gender: i.gender }));
    addLook({ id: look.id, items: items.map((i) => i.id), img: look.img, scene: look.scene, from: look.shop });
    toast(t.wardrobe.saved);
  }

  if (!CART_ON)
    // showcase mode: the pieces with price and sizes, then save, the shop's WearCast code and its own links
    return (
      <div className="grid gap-5">
        <ul className="wc-lines grid gap-3">
          {items.map((i) => (
            <li key={i.id} className="wc-line">
              <div className="th">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img width={600} height={600} src={i.img} {...itemSet(i.img)} sizes="(max-width: 640px) 30vw, 160px" alt="" loading="lazy" />
              </div>
              <div className="grid content-center gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="grid">
                    <span className="font-medium">{i.name}</span>
                    <span className="wc-muted text-sm">{i.kindLabel}</span>
                  </div>
                  <span className="whitespace-nowrap font-medium">{i.price} ₼</span>
                </div>
                {i.sizes.length > 0 && (
                  <p className="wc-sizes-plain"><span className="sr-only">{sc.sizes}: </span>{i.sizes.map((z) => <span key={z}>{z}</span>)}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-4">
          <span className="wc-muted">{deal.off ? t.x.deal.set : t.look.total}</span>
          {deal.off ? (
            <span className="wc-deal text-2xl font-medium"><s>{deal.sum} ₼</s>{deal.pay} ₼<span className="off">{fmt(t.x.deal.off, { n: deal.off })}</span></span>
          ) : (
            <span className="text-2xl font-medium">{deal.sum} ₼</span>
          )}
        </div>
        <div className="flex flex-wrap gap-3" ref={acts}>
          <SaveButton look={{ id: look.id, shop: look.shop }} sc={sc} className="grow sm:grow-0" />
          {inWardrobe ? (
            <Link href={`/${locale}/wardrobe`} className="wc-btn ghost"><span aria-hidden="true">✓</span>{t.look.inWardrobe}</Link>
          ) : (
            <button type="button" className="wc-btn ghost" onClick={toWardrobe}>{t.look.toWardrobe}</button>
          )}
        </div>
        <CodeBox shop={look.shop} sc={sc} discount={shop?.discount} />
        {shop && <ShopLinks s={shop} sc={sc} />}
        <div className={`wc-buybar ${actsSeen ? "off" : ""}`} inert={actsSeen}>
          <span className="text-lg font-medium">{deal.off ? deal.pay : deal.sum} ₼</span>
          <SaveButton look={{ id: look.id, shop: look.shop }} sc={sc} className="sm" />
        </div>
      </div>
    );

  return (
    <div className="grid gap-5">
      <ul className="wc-lines grid gap-3">
        {items.map((i) => (
          <li key={i.id} className="wc-line">
            <div className="th">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img width={600} height={600} src={i.img} {...itemSet(i.img)} sizes="(max-width: 640px) 30vw, 160px" alt="" loading="lazy" />
            </div>
            <div className="grid gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <div className="grid">
                  <span className="font-medium">{i.name}</span>
                  <span className="wc-muted text-sm">{i.kindLabel}</span>
                </div>
                <span className="whitespace-nowrap font-medium">{i.price} ₼</span>
              </div>
              <div className="wc-sizes" role="group" aria-label={`${t.look.size}: ${i.name}`} id={`sz-${i.id}`} tabIndex={-1}>
                {i.sizes.map((s) => (
                  <button key={s} type="button" className="wc-size" aria-pressed={size[i.id] === s} onClick={() => { setSize((x) => ({ ...x, [i.id]: s })); rememberSize(i.kind, s); }}>{s}</button>
                ))}
                <button type="button" className={`wc-btn ghost sm ml-auto${size[i.id] ? "" : " opacity-70"}`} onClick={() => add([i.id])}>{inBag(i.id) ? t.look.added : t.look.add}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-4">
        <span className="wc-muted">{deal.off ? t.x.deal.set : t.look.total}</span>
        {deal.off ? (
          <span className="wc-deal text-2xl font-medium"><s>{deal.sum} ₼</s>{deal.pay} ₼<span className="off">{fmt(t.x.deal.off, { n: deal.off })}</span></span>
        ) : (
          <span className="text-2xl font-medium">{deal.sum} ₼</span>
        )}
      </div>
      {warn && <p className="text-sm" role="alert">{t.look.pickSize}</p>}
      <div className="flex flex-wrap gap-3" ref={acts}>
        <button type="button" className="wc-btn" onClick={() => add(items.map((i) => i.id))}>{deal.off ? t.x.deal.buySet : t.look.addAll}</button>
        {inWardrobe ? (
          <Link href={`/${locale}/wardrobe`} className="wc-btn ghost"><span aria-hidden="true">✓</span>{t.look.inWardrobe}</Link>
        ) : (
          <button type="button" className="wc-btn ghost" onClick={toWardrobe}>{t.look.toWardrobe}</button>
        )}
      </div>
      <div className={`wc-buybar ${actsSeen ? "off" : ""}`} inert={actsSeen}>
        <span className="text-lg font-medium">{deal.off ? deal.pay : deal.sum} ₼</span>
        <button type="button" className="wc-btn sm" onClick={() => add(items.map((i) => i.id))}>{deal.off ? t.x.deal.buySet : t.look.addAll}</button>
      </div>
    </div>
  );
}
