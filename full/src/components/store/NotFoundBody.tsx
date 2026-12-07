"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import LookCard, { type CardLook } from "./LookCard";

const T = {
  az: { h: "Bu asılqan boşdur.", p: "Bu ünvanda heç nə asılmayıb. Dəstlərə qayıt və ya aşağıdakılardan birini seç.", looks: "Dəstlərə bax", home: "Ana səhifə", pick: "Bəlkə bunlardan biri?" },
  en: { h: "This hanger is empty.", p: "Nothing hangs at this address. Go back to the looks or pick one below.", looks: "See the looks", home: "Home", pick: "Maybe one of these?" },
  tr: { h: "Bu askı boş.", p: "Bu adreste asılı bir şey yok. Kombinlere dön ya da aşağıdan birini seç.", looks: "Kombinlere bak", home: "Ana sayfa", pick: "Belki bunlardan biri?" },
} as const;

/** The not-found file gets no params, so the language comes from the address on the client. */
function useLang(): Locale {
  const seg = (usePathname() ?? "/").split("/")[1];
  return seg === "en" || seg === "tr" ? seg : "az";
}

/** The words and ways out under the server-made "404" heading. */
export function NotFoundText() {
  const l = useLang();
  const t = T[l];
  return (
    <>
      <p className="wc-h2">{t.h}</p>
      <p className="wc-muted max-w-[46ch]">{t.p}</p>
      <div className="flex flex-wrap gap-3">
        <Link href={`/${l}/looks`} className="wc-btn">{t.looks}</Link>
        <Link href={`/${l}`} className="wc-btn ghost">{t.home}</Link>
      </div>
    </>
  );
}

/** Six real looks in the language of the address. */
export default function NotFoundBody({ cards }: { cards: Record<Locale, CardLook[]> }) {
  const l = useLang();
  return (
    <section className="wc-wrap wc-sec !pt-0">
      <div className="wc-sec-h"><h2 className="wc-h2">{T[l].pick}</h2></div>
      <div className="wc-grid">
        {cards[l].map((c) => <LookCard key={c.id} c={c} locale={l} />)}
      </div>
    </section>
  );
}
