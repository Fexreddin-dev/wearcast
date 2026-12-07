import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { demoCatalog } from "@/lib/store/catalog";
import { tx, cityOf } from "@/lib/store/types";
import LookCard, { cardOf } from "@/components/store/LookCard";
import { itemSet, sceneSet } from "@/lib/store/img";
import { getShowcase } from "@/i18n/showcase";
import { CART_ON, shopInfo } from "@/lib/store/mode";
import { CodeBox, ShopLinks, ViewTracker } from "@/components/store/Showcase";

export function generateStaticParams() {
  return demoCatalog().shops.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/shops/[id]">): Promise<Metadata> {
  const { locale, id } = await params;
  const s = demoCatalog().shops.find((x) => x.id === id);
  const L = isLocale(locale) ? locale : "en";
  // the shop in one line, then where it is and how it delivers: 80 to 160 characters for search results
  const description = s ? `${tx(s.about, L)} ${cityOf(s.city, L)} · ${tx(s.delivery, L)}`.slice(0, 160) : undefined;
  return { title: s?.name ?? "WearCast", description, alternates: { canonical: `/${locale}/shops/${id}` } };
}

/** One shop: its own looks, then its garments one by one. */
async function ShopView({ locale, id }: { locale: Locale; id: string }) {
  const { c, t, items, shops, looks } = await storeView(locale);
  const sc = getShowcase(locale);
  const s = shops.get(id);
  if (!s) notFound();
  const sl = looks.filter((l) => l.shop === id).map((l) => cardOf(l, items, shops, t, locale));
  const all = c.items.filter((i) => i.shop === id && i.kind !== "shoes");
  // rows of 3, 4 and 6 all close on a multiple of 12: no lone garment left on the last row (pieces used in looks first)
  const used = new Set(looks.filter((l) => l.shop === id).flatMap((l) => l.items));
  const si = all.length > 12 ? [...all].sort((a, b) => Number(used.has(b.id)) - Number(used.has(a.id))).slice(0, all.length - (all.length % 12)) : all;
  const cover = looks.filter((l) => l.shop === id && l.scene).slice(0, 2);
  // a few model + flat-lay wide cards (2 columns) so the 4-column rows always fill; never in the first row
  const wide = new Set<number>();
  let need = (4 - (sl.length % 4)) % 4;
  for (let i = 0, col = 0, last = -9; i < sl.length; i++) {
    const w = need > 0 && i >= 5 && col <= 2 && !!sl[i].scene && i - last >= 4;
    if (w) { wide.add(i); need--; last = i; }
    col = (col + (w ? 2 : 1)) % 4;
  }
  const lookOf = new Map<string, string>();
  for (const l of looks) for (const iid of l.items) if (!lookOf.has(iid)) lookOf.set(iid, l.id);
  return (
    <>
      <header className="wc-shophead pb-8">
        <div className="grid content-end gap-3">
          {s.demo && <span className="wc-demo !static w-fit">{t.common.demoBanner}</span>}
          <h1 className="wc-display !text-[clamp(2.6rem,7vw,5rem)]">{s.name}</h1>
          <p className="wc-lead max-w-[56ch]">{tx(s.about, locale)}</p>
          <p className="wc-muted text-sm">{cityOf(s.city, locale)} · {t.look.delivery}: {tx(s.delivery, locale)}</p>
          {!CART_ON && (
            <div className="wc-shopcontact mt-3 max-w-[560px]">
              <CodeBox shop={s.id} sc={sc} discount={s.discount} />
              <ShopLinks s={shopInfo(s)} sc={sc} />
            </div>
          )}
          <ViewTracker shop={s.id} />
        </div>
        {cover.length === 2 && (
          // the shop's first two looks laid flat, whole: fills the right half of the header on wide screens only
          <div className="cover">
            {cover.map((l) => (
              <Link key={l.id} href={`/${locale}/looks/${l.id}`} tabIndex={-1} aria-label={cardOf(l, items, shops, t, locale).title}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.scene!} {...sceneSet(l.scene)} sizes="280px" alt="" width={960} height={1200} loading="lazy" decoding="async" />
              </Link>
            ))}
          </div>
        )}
      </header>
      <section className="grid gap-6">
        <h2 className="wc-h3">{t.nav.looks} · {sl.length}</h2>
        <div className="wc-grid four">
          {sl.map((k, i) => (
            <LookCard key={k.id} c={k} locale={locale} eager={i < 4} wide={wide.has(i)} />
          ))}
        </div>
      </section>
      <section className="wc-sec grid gap-6">
        <h2 className="wc-h3">{t.common.garments} · {si.length}</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {si.map((i) => (
            <li key={i.id}>
              <Link href={`/${locale}/looks/${lookOf.get(i.id) ?? ""}`} className="wc-card">
                <div className="wc-tile !aspect-square bg-[var(--card)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.img} {...itemSet(i.img)} sizes="(max-width: 640px) 30vw, 180px" alt={tx(i.name, locale)} width={600} height={600} loading="lazy" className="!object-contain p-3" />
                </div>
                <span className="s line-clamp-2 !whitespace-normal">{tx(i.name, locale)}</span>
                <span className="t">{i.price} ₼</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default async function ShopPage({ params }: PageProps<"/[locale]/shops/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <div className="wc-wrap py-8">
      <Link href={`/${locale}/shops`} className="wc-link mb-6 inline-block">
        ← {t.nav.shops}
      </Link>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <ShopView locale={locale} id={id} />
      </Suspense>
    </div>
  );
}
