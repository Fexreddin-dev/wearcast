import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";

import { getShowcase } from "@/i18n/showcase";
import { storeView } from "@/lib/store/view";
import { cityOf } from "@/lib/store/types";
import { shopInfo } from "@/lib/store/mode";
import LookCard, { cardOf } from "@/components/store/LookCard";
import SavedView from "@/components/store/SavedView";
import { SavedSkeleton } from "@/components/store/SavedSkeleton";

export async function generateMetadata({ params }: PageProps<"/[locale]/saved">): Promise<Metadata> {
  const { locale } = await params;
  const sc = getShowcase(isLocale(locale) ? locale : "en");
  return { title: sc.saved, robots: { index: false }, alternates: { canonical: `/${locale}/saved` } };
}

async function Saved({ locale }: { locale: Locale }) {
  const { t, items, shops, looks } = await storeView(locale);
  const sc = getShowcase(locale);
  const cards = Object.fromEntries(looks.map((l) => [l.id, cardOf(l, items, shops, t, locale)]));
  const shopList = Object.fromEntries([...shops.values()].map((s) => [s.id, { ...shopInfo(s), city: cityOf(s.city, locale) }]));
  // nothing saved yet: three looks to start from, one per model
  const seen = new Set<string>();
  const start = looks.filter((l) => { const m = cards[l.id].model; if (seen.has(m)) return false; seen.add(m); return true; }).slice(0, 3);
  const suggest = (
    <section className="grid gap-4" aria-labelledby="sv-start">
      <h2 id="sv-start" className="wc-h3">{getShowcase(locale).startH}</h2>
      <div className="wc-grid">{start.map((l) => <LookCard key={l.id} c={cards[l.id]} locale={locale} eager />)}</div>
    </section>
  );
  return <SavedView cards={cards} shops={shopList} sc={sc} t={{ looks: t.nav.looks, open: t.look.open }} locale={locale} suggest={suggest} />;
}

export default async function SavedPage({ params }: PageProps<"/[locale]/saved">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sc = getShowcase(locale);
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <header className="grid gap-2">
        <h1 className="wc-h2">{sc.saved}</h1>
        <p className="wc-muted max-w-[60ch]">{sc.perShop}</p>
      </header>
      <Suspense fallback={<SavedSkeleton />}>
        <Saved locale={locale} />
      </Suspense>
    </div>
  );
}
