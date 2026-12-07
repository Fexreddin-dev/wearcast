"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/store";
import type { ShowcaseDict } from "@/i18n/showcase";
import type { ShopInfo } from "@/lib/store/mode";
import type { CardLook } from "./LookCard";
import QuickCard from "./QuickCard";
import { CodeBox, Heart, ShopLinks } from "./Showcase";
import { useStore } from "./state";

/** Saved looks, grouped by shop (one look = one shop): each shop with its WearCast code and its own links. */
export default function SavedView({ cards, shops, sc, t, locale, suggest }: {
  cards: Record<string, CardLook>; shops: Record<string, ShopInfo & { city: string }>; sc: ShowcaseDict; t: { looks: string; open: string }; locale: Locale; suggest: ReactNode;
}) {
  const { saved, ready } = useStore();
  // 7 Dec (jury r3, LCP): before the saved list is read on this device the empty state is drawn on the server,
  // so a first visit paints its pictures at once instead of a grey block
  const live = ready ? saved.filter((s) => cards[s.id] && shops[s.shop]) : [];
  if (!live.length)
    return (
      <div className="grid gap-8">
        <div className="wc-empty">
          <span className="ic" aria-hidden="true"><Heart /></span>
          <p className="wc-h3">{sc.emptyT}</p>
          <p className="wc-muted max-w-[44ch]">{sc.emptyS}</p>
          <Link href={`/${locale}/looks`} className="wc-btn w-fit">{t.looks}</Link>
        </div>
        {suggest}
      </div>
    );
  const byShop = new Map<string, string[]>();
  for (const s of live) byShop.set(s.shop, [...(byShop.get(s.shop) ?? []), s.id]);
  return (
    <div className="grid gap-10">
      {[...byShop.entries()].map(([sid, ids]) => {
        const s = shops[sid];
        return (
          <section key={sid} className="wc-savedshop" aria-labelledby={`sv-${sid}`}>
            <div className="head">
              <div className="grid gap-1">
                <h2 id={`sv-${sid}`} className="wc-h3"><Link href={`/${locale}/shops/${sid}`} className="hover:underline">{s.name}</Link></h2>
                <span className="wc-muted text-sm">{s.city} · {fmt(sc.looksN, { n: ids.length })}</span>
              </div>
              <CodeBox shop={sid} sc={sc} discount={s.discount} />
            </div>
            <div className="wc-grid">
              {ids.map((id) => <QuickCard key={id} c={cards[id]} locale={locale} />)}
            </div>
            <ShopLinks s={s} sc={sc} />
          </section>
        );
      })}
    </div>
  );
}
