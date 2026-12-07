import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { tx, cityOf } from "@/lib/store/types";

export async function generateMetadata({ params }: PageProps<"/[locale]/shops">): Promise<Metadata> {
  const { locale } = await params;
  const t = getStore(isLocale(locale) ? locale : "en");
  return { title: t.nav.shops, alternates: { canonical: `/${locale}/shops` } };
}

async function List({ locale }: { locale: Locale }) {
  const { c, t, looks } = await storeView(locale);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {c.shops.map((s) => {
        const sl = looks.filter((l) => l.shop === s.id);
        return (
          <Link key={s.id} href={`/${locale}/shops/${s.id}`} className="wc-card">
            <div className="grid grid-cols-3 gap-2">
              {sl.slice(0, 3).map((l) => (
                <div key={l.id} className="wc-tile model !aspect-[3/4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img width={453} height={1400} src={l.img} alt="" loading="lazy" />
                </div>
              ))}
            </div>
            <div className="row">
              <span className="wc-h3">{s.name}</span>
              <span className="s">{t.filters.count.replace("{n}", String(sl.length))}</span>
            </div>
            <span className="s">{cityOf(s.city, locale)} · {tx(s.about, locale)}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default async function ShopsPage({ params }: PageProps<"/[locale]/shops">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <h1 className="wc-h2">{t.nav.shops}</h1>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <List locale={locale} />
      </Suspense>
    </div>
  );
}
