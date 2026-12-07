import { preload } from "react-dom";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import AvatarRoom, { type RoomModel } from "@/components/store/AvatarRoom";
import { cardOf } from "@/components/store/LookCard";
import { LIVE } from "@/lib/store/live";
import { storeView } from "@/lib/store/view";

export async function generateMetadata({ params }: PageProps<"/[locale]/avatar">): Promise<Metadata> {
  const { locale } = await params;
  const t = getStore(isLocale(locale) ? locale : "en");
  return { title: t.x.avatar.title, alternates: { canonical: `/${locale}/avatar` } };
}

// 6 Dec night: only the owner's two house models. Every set on the site now shows them, so the man (m1) wears all
// men's sets and the woman (f2) all women's; the older f1/m2/m3 front pictures showed other people.
const MODELS = ["f2", "m1"] as const;

async function Room({ locale, sp }: { locale: Locale; sp: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await sp;
  const { t, items, shops, looks } = await storeView(locale);
  const models: RoomModel[] = MODELS.map((id) => ({
    id,
    who: (id.startsWith("m") ? "m" : "f") as RoomModel["who"],
    img: `/assets/avatars/${id}-front.webp`,
    looks: looks
      .filter((l) => l.gender === (id.startsWith("m") ? "m" : "f"))
      .map((l) => ({ id: l.id, img: l.img, title: cardOf(l, items, shops, t, locale).title, items: l.items, live: LIVE[l.id] })),
  })).filter((m) => m.looks.length > 0); // a model whose sets were all taken off (6 Dec: m3) is not shown
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  const want = { items: one(q.items).split(/[+ ]/).filter(Boolean).slice(0, 8), look: one(q.look) || null };
  return <AvatarRoom t={t} locale={locale} models={models} want={want} />;
}

/** Avatar room: ready models and the user's own avatars (kept on this device), dressed in looks made for them. */
export default async function AvatarPage({ params, searchParams }: PageProps<"/[locale]/avatar">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  preload(`/assets/avatars/${MODELS[0]}-front.webp`, { as: "image", fetchPriority: "high" }); // the room's first picture is its LCP
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <h1 className="wc-h2">{t.x.avatar.title}</h1>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <Room locale={locale} sp={searchParams} />
      </Suspense>
    </div>
  );
}
