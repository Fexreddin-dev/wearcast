import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { cardOf } from "@/components/store/LookCard";
import LooksBrowser from "@/components/store/LooksBrowser";

export async function generateMetadata({ params }: PageProps<"/[locale]/looks">): Promise<Metadata> {
  const { locale } = await params;
  const t = getStore(isLocale(locale) ? locale : "en");
  return { title: t.nav.looks, description: t.home.lead, alternates: { canonical: `/${locale}/looks` } };
}

async function List({ locale }: { locale: Locale }) {
  const { t, items, shops, looks } = await storeView(locale);
  const data = looks.map((l) => ({ ...cardOf(l, items, shops, t, locale), occ: l.occ, season: l.season, band: l.band, gender: l.gender }));
  return <LooksBrowser looks={data} t={t} locale={locale} />;
}

export default async function LooksPage({ params }: PageProps<"/[locale]/looks">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-6 py-10">
      <h1 className="wc-h2">{t.nav.looks}</h1>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <List locale={locale} />
      </Suspense>
    </div>
  );
}
