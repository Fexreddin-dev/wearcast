import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { getShowcase } from "@/i18n/showcase";
import { isStaff, myShopId } from "@/lib/store/access";
import { demoCatalog } from "@/lib/store/catalog";
import { LOCAL, listShops } from "@/lib/store/local";
import ShopPanel from "@/components/store/ShopPanel";

export async function generateMetadata({ params }: PageProps<"/[locale]/shop-panel">): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? getShowcase(locale).panel.metaTitle : "Shop panel", robots: { index: false } };
}

async function Gate({ locale, sp }: { locale: Locale; sp: Promise<Record<string, string | string[] | undefined>> }) {
  const t = getStore(locale);
  const want = (await sp).shop;
  const staff = await isStaff();
  const mine = await myShopId(typeof want === "string" ? want : null);
  const local = LOCAL ? await listShops() : [];
  const all = [...demoCatalog().shops, ...local.filter((s) => s.name && !demoCatalog().shops.some((d) => d.id === s.id))].map((s) => ({ id: s.id, name: s.name }));
  const shops = staff ? all : all.filter((s) => s.id === mine);
  if (!shops.length)
    return (
      <div className="wc-panel wc-gate">
        <div className="grid content-center justify-items-start gap-5">
          <p className="wc-lead">{t.panel.noShop}</p>
          <ol className="wc-gate-list">
            {getShowcase(locale).panel.gate.map((g, k) => <li key={k}><span className="n">0{k + 1}</span>{g}</li>)}
          </ol>
          <div className="flex flex-wrap gap-3">
            <Link href={`/${locale}/login`} className="wc-btn">{t.nav.signIn}</Link>
            <Link href={`/${locale}/for-shops`} className="wc-btn ghost">{t.nav.forShops}</Link>
          </div>
        </div>
        <div className="wc-gate-pic" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/demo/looks-sm/f2-02.webp" alt="" width={400} height={1448} loading="lazy" decoding="async" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/demo/scenes-sm/f2-02.webp" alt="" width={480} height={600} loading="lazy" decoding="async" />
        </div>
      </div>
    );
  if (!LOCAL) return <p className="wc-panel">{t.panel.notLive}</p>;
  return <ShopPanel t={t} sc={getShowcase(locale)} locale={locale} shops={shops} staff={staff} initialShop={mine && shops.some((s) => s.id === mine) ? mine : null} />;
}

export default async function ShopPanelPage({ params, searchParams }: PageProps<"/[locale]/shop-panel">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <h1 className="wc-h2">{t.panel.title}</h1>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <Gate locale={locale} sp={searchParams} />
      </Suspense>
    </div>
  );
}
