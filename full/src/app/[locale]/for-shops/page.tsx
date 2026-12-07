import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { shownDemoLooks } from "@/lib/store/catalog";
import { sceneSet } from "@/lib/store/img";
import { SUPPORT } from "@/components/store/SiteFooter";

export async function generateMetadata({ params }: PageProps<"/[locale]/for-shops">): Promise<Metadata> {
  const { locale } = await params;
  const t = getStore(isLocale(locale) ? locale : "en");
  return { title: t.forShops.title, description: t.forShops.lead, alternates: { canonical: `/${locale}/for-shops` } };
}

export default async function ForShopsPage({ params }: PageProps<"/[locale]/for-shops">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  const l = shownDemoLooks().find((x) => x.id === "f2-02") ?? shownDemoLooks()[0];
  const steps = [
    [t.forShops.s1t, t.forShops.s1],
    [t.forShops.s2t, t.forShops.s2],
    [t.forShops.s3t, t.forShops.s3],
  ];
  return (
    <div className="wc-wrap py-10">
      <section className="wc-split">
        <div className="grid gap-5">
          <h1 className="wc-display !text-[clamp(2.6rem,7vw,5.4rem)]">{t.forShops.title}</h1>
          <p className="wc-lead max-w-[46ch]">{t.forShops.lead}</p>
          <div className="flex flex-wrap gap-3">
            <a href={`mailto:${SUPPORT}?subject=WearCast`} className="wc-btn">{t.home.forShopsCta}</a>
            <Link href={`/${locale}/shop-panel`} className="wc-btn ghost">{t.forShops.panel}</Link>
          </div>
        </div>
        {l && (
          <div className="grid grid-cols-2 gap-3">
            <div className="wc-tile model">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.img} alt="" width={453} height={1400} fetchPriority="high" />
              <span className="lab">{t.look.onModel}</span>
            </div>
            {l.scene && (
              <div className="wc-tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.scene} {...sceneSet(l.scene)} sizes="(max-width: 760px) 50vw, 25vw" alt="" width={960} height={1200} />
                <span className="lab">{t.look.scene}</span>
              </div>
            )}
          </div>
        )}
      </section>
      <ol className="wc-sec grid gap-4 md:grid-cols-3">
        {steps.map(([h, b], i) => (
          <li key={h} className="wc-panel grid content-start gap-2">
            <span className="wc-kicker">0{i + 1}</span>
            <h2 className="wc-h3">{h}</h2>
            <p className="wc-muted">{b}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
