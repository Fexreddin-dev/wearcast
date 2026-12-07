import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { preload } from "react-dom";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore, kindName } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { shownDemoLooks } from "@/lib/store/catalog";
import { tx, cityOf, modelOf } from "@/lib/store/types";
import LookCard, { cardOf } from "@/components/store/LookCard";
import LookBuy from "@/components/store/LookBuy";
import { sceneSet } from "@/lib/store/img";
import { getShowcase } from "@/i18n/showcase";
import { ViewTracker } from "@/components/store/Showcase";
import { shopInfo } from "@/lib/store/mode";

export function generateStaticParams() {
  return shownDemoLooks().map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/looks/[id]">): Promise<Metadata> {
  const { locale, id } = await params;
  const loc = isLocale(locale) ? locale : "en";
  const t = getStore(loc);
  const l = shownDemoLooks().find((x) => x.id === id);
  if (!l) return { title: t.nav.looks };
  const v = await storeView(loc);
  const k = cardOf(l, v.items, v.shops, v.t, loc);
  const shopName = v.shops.get(l.shop)?.name;
  // search titles stay short (≤ 70 with the site name): the shop's name is added only when it fits
  const full = shopName ? `${k.title} · ${shopName}` : k.title;
  const title = full.length <= 58 ? full : k.title.length <= 58 ? k.title : `${k.title.slice(0, 56).replace(/\s+\S*$/, "")}…`;
  return { title, description: tx(l.why, loc) || t.home.lead, openGraph: { images: [l.img] }, alternates: { canonical: `/${locale}/looks/${id}` } };
}

async function LookView({ locale, id }: { locale: Locale; id: string }) {
  const { t, items, shops, looks } = await storeView(locale);
  const l = looks.find((x) => x.id === id);
  if (!l) notFound();
  const shop = shops.get(l.shop);
  const k = cardOf(l, items, shops, t, locale);
  const buy = l.items
    .map((iid) => items.get(iid))
    .filter((i) => !!i)
    .map((i) => ({ id: i.id, name: tx(i.name, locale), kind: i.kind, kindLabel: kindName(t, i.kind, i.gender), price: i.price, sizes: i.sizes, img: i.img, warmth: i.warmth, shop: i.shop, gender: i.gender }));
  // similar looks: a different model first (one look per model), so the row is not the same person four times
  const pool = looks.filter((x) => x.id !== l.id && x.gender === l.gender && x.occ.some((o) => l.occ.includes(o)));
  const who = (id: string) => modelOf(looks.find((x) => x.id === id) ?? { id });
  const picked: typeof pool = [];
  const wide = [...pool, ...looks.filter((x) => x.id !== l.id && x.gender === l.gender && !pool.includes(x))];
  for (const x of wide) if (picked.length < 4 && who(x.id) !== who(l.id) && !picked.some((p) => who(p.id) === who(x.id))) picked.push(x);
  for (const x of wide) if (picked.length < 3 && who(x.id) === who(l.id) && !picked.includes(x)) picked.push(x);
  for (const x of pool) if (picked.length < 4 && !picked.includes(x)) picked.push(x);
  const similar = picked.map((x) => cardOf(x, items, shops, t, locale));
  return (
    <>
      <div className="wc-lookpage">
        <div className="wc-look-pics">
          <figure className="wc-tile model">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="vt-look" width={453} height={1400} src={l.img} alt={k.title} fetchPriority="high" />
            <figcaption className="lab">{t.look.onModel}</figcaption>
          </figure>
          {l.scene && (
            <figure className="wc-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img width={960} height={1200} src={l.scene} {...sceneSet(l.scene)} sizes="(max-width: 760px) 50vw, 28vw" alt="" fetchPriority="high" />
              <figcaption className="lab">{t.look.scene}</figcaption>
            </figure>
          )}
        </div>
        <div className="grid content-start gap-6">
          <div className="grid gap-2">
            
            <h1 className="wc-h2">{k.title}</h1>
            {shop && (
              <Link href={`/${locale}/shops/${shop.id}`} className="wc-link w-fit">
                {shop.name} · {cityOf(shop.city, locale)}
              </Link>
            )}
          </div>
          <LookBuy look={{ id: l.id, img: l.img, scene: l.scene, shop: l.shop, setPrice: l.setPrice }} items={buy} t={t} sc={getShowcase(locale)} shop={shop ? shopInfo(shop) : undefined} />
          <ViewTracker shop={l.shop} look={l.id} />
          {tx(l.why, locale) && (
            <div className="grid gap-1">
              <h2 className="wc-label">{t.look.why}</h2>
              <p className="wc-muted">{tx(l.why, locale)}</p>
            </div>
          )}
          {shop && (
            <div className="grid gap-1">
              <h2 className="wc-label">{t.look.delivery}</h2>
              <p className="wc-muted">{tx(shop.delivery, locale)}</p>
            </div>
          )}
        </div>
      </div>
      {similar.length > 0 && (
        <section className="wc-sec">
          <h2 className="wc-h2 mb-6">{t.look.similar}</h2>
          <div className={`wc-grid sim ${similar.length >= 4 ? "four" : ""}`}>
            {similar.map((s) => (
              <LookCard key={s.id} c={s} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default async function LookPage({ params }: PageProps<"/[locale]/looks/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  const dl = shownDemoLooks().find((x) => x.id === id);
  // both look pictures are above the fold (the LCP is one of them): start them with the static shell
  if (dl) preload(dl.img, { as: "image", fetchPriority: "high" });
  const ss = sceneSet(dl?.scene).srcSet;
  if (dl?.scene) preload(dl.scene, { as: "image", fetchPriority: "high", ...(ss ? { imageSrcSet: ss, imageSizes: "(max-width: 760px) 50vw, 28vw" } : {}) });
  return (
    <div className="wc-wrap py-8">
      <Link href={`/${locale}/looks`} className="wc-link mb-6 inline-block">
        ← {t.nav.looks}
      </Link>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <LookView locale={locale} id={id} />
      </Suspense>
    </div>
  );
}
