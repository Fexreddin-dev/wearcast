import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { tx } from "@/lib/store/types";
import StylistView from "@/components/store/StylistView";

export async function generateMetadata({ params }: PageProps<"/[locale]/stylist">): Promise<Metadata> {
  const { locale } = await params;
  const t = getStore(isLocale(locale) ? locale : "en");
  return { title: t.stylist.title, description: t.stylist.desc, alternates: { canonical: `/${locale}/stylist` } };
}

async function Body({ locale }: { locale: Locale }) {
  const { c, t, items, looks } = await storeView(locale);
  const shopItems = c.items.map((i) => ({ id: i.id, kind: i.kind, warmth: i.warmth, name: tx(i.name, locale), img: i.img, from: i.shop, gender: i.gender, price: i.price }));
  const shopLooks = looks.map((l) => ({ id: l.id, items: l.items, occ: l.occ, img: l.img, scene: l.scene, shop: l.shop, gender: l.gender, price: Math.round(l.items.reduce((s, id) => s + (items.get(id)?.price ?? 0), 0)) }));
  return <StylistView t={t} locale={locale} shopLooks={shopLooks} shopItems={shopItems} />;
}

export default async function StylistPage({ params }: PageProps<"/[locale]/stylist">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <div className="grid gap-2">
        <h1 className="wc-h2">{t.stylist.title}</h1>
        <p className="wc-muted">{t.stylist.lead}</p>
      </div>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <Body locale={locale} />
      </Suspense>
    </div>
  );
}
