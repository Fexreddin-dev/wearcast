import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { OCCS, tx, cityOf, modelOf } from "@/lib/store/types";
import LookCard, { cardOf } from "@/components/store/LookCard";
import HeroStage from "@/components/store/HeroStage";
import { LIVE } from "@/lib/store/live";
import Reveal from "@/components/store/Reveal";
import { lookSet, sceneSet } from "@/lib/store/img";
import { getShowcase } from "@/i18n/showcase";
import { CART_ON } from "@/lib/store/mode";
import { TodayWeather, TodayWeatherSkeleton } from "@/components/store/TodayWeather";

// 6 Dec night: f1-04 and m3-10 left the showcase (face flaws), the owner's house models take their place
const HERO = ["m2-09", "f2-02", "f2-07"]; // 7 Dec owner: m1-01 hidden (face) // 7 Dec owner: m2-12, m2-06 hidden (collar fringe), m2-02 (colours clash) // 7 Dec: m2-05 hidden (shirt flaw)
// the wide band shows a set with colour and pattern; the first one free of the showcase and the grid wins
const FEAT_PICK = ["f2-14", "f1-15", "f2-01"]; // 7 Dec owner: f1-10 (knit dress) removed everywhere // 7 Dec: m2-13 hidden (model puffer and trousers differ from the set)
const FEAT: Record<Locale, { k: string; go: string }> = {
  az: { k: "Həftənin dəsti", go: "Dəstə bax" },
  en: { k: "Look of the week", go: "See the look" },
  tr: { k: "Haftanın kombini", go: "Kombine bak" },
};

async function Home({ locale }: { locale: Locale }) {
  const { c, t, items, shops, looks } = await storeView(locale);
  const slides = HERO.map((id) => looks.find((l) => l.id === id)).filter((l) => !!l).concat(looks.filter((l) => !HERO.includes(l.id)).slice(0, Math.max(0, 3 - HERO.length)));
  // newest looks, dealt one model at a time so the grid never shows the same person side by side; 9 fill 3x3, wide screens show 8 (4x2)
  const groups = new Map<string, typeof looks>();
  for (const l of looks) { const g = modelOf(l); groups.set(g, [...(groups.get(g) ?? []), l]); }
  const dealt: typeof looks = [];
  for (let r = 0; dealt.length < looks.length; r++) for (const g of groups.values()) if (g[r]) dealt.push(g[r]);
  // s28 (jury r4): the showcase looks are not repeated in the grid
  // 7 Dec: the wide still is chosen first (from the hand-picked list), so a thin catalogue never hands it a weaker set
  const free = (l: (typeof looks)[number]) => !!l.scene && !HERO.includes(l.id);
  const featL = FEAT_PICK.map((id) => looks.find((l) => l.id === id)).find((l) => l && free(l)) ?? dealt.find(free);
  // the grid takes full rows only: 6 (3x2) on every screen, 8 (4x2 on wide) when the catalogue has them
  const pool = dealt.filter((l) => !HERO.includes(l.id) && l !== featL);
  // one warm set is kept out of the grid for "look of the day", so the band never repeats a card right below it
  const keep = pool.find((l) => l.season === "winter") ?? pool.find((l) => l.season === "autumn");
  const rest = pool.filter((l) => l !== keep);
  const nNew = rest.length >= 8 ? 8 : Math.min(6, rest.length);
  const newestL = rest.slice(0, nNew >= 3 && nNew < 8 ? nNew - (nNew % 3) : nNew); // full rows of three (no orphan card)
  const newest = newestL.map((l) => cardOf(l, items, shops, t, locale));
  // the wardrobe band shows two flat sets (one for her, one for him) that are not already the showcase or the wide still
  const ownPics = (["f", "m"] as const).map((g) => pool.find((l) => l.scene && l.gender === g)).filter((l) => !!l);
  const feat = featL ? cardOf(featL, items, shops, t, locale) : null;
  // every place gets its own picture
  const used = new Set<string>();
  const places = OCCS.map((o) => {
    const l = dealt.find((x) => x.occ.includes(o) && !used.has(x.id)) ?? looks.find((x) => x.occ.includes(o));
    if (l) used.add(l.id);
    return { o, l };
  }).filter((p) => p.l);
  return (
    <>
      <section className="wc-wrap wc-hero">
        <div className="grid gap-6">
          <h1 className="wc-display">{t.home.title.split(/(?<=\.)\s+/).map((p) => <span key={p} className="ln">{p}</span>)}</h1>
          <p className="wc-lead max-w-[34ch]">{CART_ON ? t.home.lead : getShowcase(locale).lead}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/${locale}/looks`} className="wc-btn">{t.home.cta}</Link>
            <Link href={`/${locale}/wardrobe`} className="wc-btn ghost">{t.home.cta2}</Link>
          </div>
        </div>
        <HeroStage
          open={t.look.open}
          pick={t.home.newest}
          zones={t.x.hero}
          slides={slides.map((l) => {
            const k = cardOf(l, items, shops, t, locale);
            return { id: l.id, img: l.img, scene: l.scene, label: k.title, price: `${k.price} ₼ · ${k.sub}`, href: `/${locale}/looks/${l.id}`, live: LIVE[l.id], pieces: (k.pieces ?? []).map((p) => ({ img: p.img, k: p.k })) };
          })}
        />
      </section>

      <section className="wc-wrap wc-todaysec" aria-label={getShowcase(locale).today}>
        <Suspense fallback={<TodayWeatherSkeleton />}>
          <TodayWeather locale={locale} t={t} looks={looks} items={items} shops={shops} skip={[HERO[0], ...(featL ? [featL.id] : []), ...newestL.map((l) => l.id)]} />
        </Suspense>
      </section>

      <section className="wc-wrap wc-sec">
        <Reveal className="wc-sec-h">
          <h2 className="wc-h2">{t.home.newest}</h2>
          <Link href={`/${locale}/looks`} className="wc-link">{t.home.all} →</Link>
        </Reveal>
        <Reveal className={`wc-grid ${newest.length >= 8 ? "four cap8" : ""}`}>
          {newest.map((k) => <LookCard key={k.id} c={k} locale={locale} />)}
        </Reveal>
      </section>

      {featL && feat && (
        <section className="wc-wrap"><Reveal>
          <Link href={`/${locale}/looks/${featL.id}`} className="wc-feature">
            <span className="pics">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={featL.scene!} {...sceneSet(featL.scene!)} sizes="(max-width: 899px) 100vw, 460px" alt="" width={960} height={1200} loading="lazy" decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="on" src={featL.img} {...lookSet(featL.img)} sizes="(max-width: 899px) 40vw, 260px" alt="" width={featL.w} height={featL.h} loading="lazy" decoding="async" aria-hidden="true" />
            </span>
            <span className="cap">
              <span className="k">{FEAT[locale].k}</span>
              <span className="wc-h2">{feat.title}</span>
              <span className="wc-muted">{feat.wx && <span className="wc-wxtag">{feat.wx}</span>}{feat.sub}</span>
              <span className="flex flex-wrap items-center gap-4">
                <span className="text-lg font-medium">{feat.was ? <span className="wc-deal"><s>{feat.was} ₼</s>{feat.price} ₼</span> : `${feat.price} ₼`}</span>
                <span className="wc-btn sm">{FEAT[locale].go}</span>
              </span>
            </span>
          </Link>
        </Reveal></section>
      )}

      <section className="wc-wrap wc-sec">
        <Reveal className="wc-sec-h"><h2 className="wc-h2">{t.home.places}</h2></Reveal>
        <Reveal className="wc-rail places">
          {places.map(({ o, l }) => (
            <Link key={o} href={`/${locale}/looks?occ=${o}`} className="wc-place">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img width={453} height={1400} src={l!.img} {...lookSet(l!.img)} sizes="(max-width: 760px) 52vw, 16vw" alt="" loading="lazy" decoding="async" />
              <span>{t.occ[o]}</span>
            </Link>
          ))}
        </Reveal>
      </section>

      <section className="wc-wrap wc-sec">
        <Reveal className="wc-sec-h">
          <h2 className="wc-h2">{t.home.shops}</h2>
          <Link href={`/${locale}/shops`} className="wc-link">{t.home.all} →</Link>
        </Reveal>
        <Reveal className="grid gap-4 md:grid-cols-2">
          {c.shops.map((s) => {
            const sl = looks.filter((l) => l.shop === s.id);
            return (
              <Link key={s.id} href={`/${locale}/shops/${s.id}`} className="wc-panel grid items-end gap-4 sm:grid-cols-[1fr_auto]">
                <div className="grid gap-1">
                  <span className="wc-h3">{s.name}</span>
                  <span className="wc-muted text-sm">{tx(s.about, locale)}</span>
                  <span className="wc-muted text-sm">{cityOf(s.city, locale)} · {t.filters.count.replace("{n}", String(sl.length))}</span>
                </div>
                <div className="flex w-full overflow-hidden rounded-2xl bg-[var(--scene)] sm:w-auto">
                  {sl.slice(0, 3).map((l) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img width={453} height={1400} key={l.id} src={l.img} {...lookSet(l.img)} sizes="(max-width: 639px) 34vw, 80px" alt="" loading="lazy" className="h-40 min-w-0 flex-1 object-contain object-bottom pt-2 sm:h-28 sm:w-20 sm:flex-none" />
                  ))}
                </div>
              </Link>
            );
          })}
        </Reveal>
      </section>

      <section className="wc-wrap wc-sec">
        <Reveal className="wc-split">
          <div className="grid gap-4">
            <h2 className="wc-h2">{t.home.wardrobeT}</h2>
            <p className="wc-lead">{t.home.wardrobeS}</p>
            <div className="flex flex-wrap gap-3">
              <Link href={`/${locale}/wardrobe`} className="wc-btn">{t.nav.wardrobe}</Link>
              <Link href={`/${locale}/stylist`} className="wc-btn ghost">{t.nav.stylist}</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {ownPics.map((l) => (
              <div key={l.id} className="wc-tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img width={960} height={1200} src={l.scene!} {...sceneSet(l.scene!)} sizes="(max-width: 767px) 46vw, 24vw" alt="" loading="lazy" decoding="async" />
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="wc-wrap wc-sec">
        <Reveal className="wc-panel grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div className="grid gap-2">
            <h2 className="wc-h2">{t.home.forShopsT}</h2>
            <p className="wc-muted max-w-[60ch]">{t.home.forShopsS}</p>
          </div>
          <Link href={`/${locale}/for-shops`} className="wc-btn w-fit">{t.home.forShopsCta}</Link>
        </Reveal>
      </section>
    </>
  );
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <Suspense fallback={<div className="wc-wrap wc-hero"><p className="wc-muted">{t.common.loading}</p></div>}>
      <Home locale={locale} />
    </Suspense>
  );
}
