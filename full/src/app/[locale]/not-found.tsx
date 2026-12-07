import type { Metadata } from "next";
import NotFoundBody, { NotFoundText } from "@/components/store/NotFoundBody";
import { locales, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { demoCatalog, indexItems } from "@/lib/store/catalog";
import { cardOf, type CardLook } from "@/components/store/LookCard";
import type { Shop } from "@/lib/store/types";

export const metadata: Metadata = { title: "404", robots: { index: false } };

const PICKS = ["f2-02", "f2-14", "f2-07", "m2-09", "f1-01"]; // 7 Dec owner: m1-01 hidden (face) // 7 Dec owner: m2-06 hidden

/** Branded 404 inside the store layout (header and footer stay), in the language of the address, with six real looks. */
export default function NotFound() {
  const c = demoCatalog();
  const items = indexItems(c.items);
  const shops = new Map<string, Shop>(c.shops.map((s) => [s.id, s]));
  const picks = PICKS.map((id) => c.looks.find((l) => l.id === id)).filter((l) => !!l);
  const cards = Object.fromEntries(locales.map((l) => [l, picks.map((x) => cardOf(x, items, shops, getStore(l), l))])) as Record<Locale, CardLook[]>;
  return (
    <>
      {/* the heading is made on the server (the same in every language), the words under it follow the address */}
      <div className="wc-wrap grid items-center gap-16 pt-4 pb-8 md:min-h-[50svh] md:grid-cols-2 md:gap-16 md:pt-16">
        <div className="grid justify-items-start gap-5">
          <h1 className="wc-display !text-[clamp(4.5rem,14vw,10rem)] leading-none">404</h1>
          <NotFoundText />
        </div>
        {/* two models side by side fill the right half, so no empty middle on wide screens */}
        <div className="hidden w-full max-w-[560px] grid-cols-2 gap-4 justify-self-end md:grid">
          {["m2-09", "f2-14"].map((id) => (
            <div key={id} className="wc-tile model">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/assets/demo/looks-sm/${id}.webp`} alt="" width={453} height={1400} loading="lazy" decoding="async" />
            </div>
          ))}
        </div>
      </div>
      <NotFoundBody cards={cards} />
    </>
  );
}
