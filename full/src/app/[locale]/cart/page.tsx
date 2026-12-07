import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CART_ON } from "@/lib/store/mode";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { storeView } from "@/lib/store/view";
import { tx } from "@/lib/store/types";
import CartView, { type CartItem } from "@/components/store/CartView";
import LookCard, { cardOf } from "@/components/store/LookCard";

const MAYBE: Record<Locale, string> = { az: "Bəlkə bunlardan biri?", en: "Maybe one of these?", tr: "Belki bunlardan biri?" };

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getStore(isLocale(locale) ? locale : "en").cart.title, robots: { index: false } };
}

async function Bag({ locale }: { locale: Locale }) {
  const { c, t, items: byId, shops: shopMap, looks } = await storeView(locale);
  const items: Record<string, CartItem> = Object.fromEntries(c.items.map((i) => [i.id, { id: i.id, name: tx(i.name, locale), price: i.price, img: i.img, shop: i.shop, sizes: i.sizes }]));
  const shops = Object.fromEntries(c.shops.map((s) => [s.id, s.name]));
  const deals = c.looks.filter((l) => l.setPrice).map((l) => ({ id: l.id, items: l.items, setPrice: l.setPrice! }));
  // an empty basket still shows something to wear: three sets with a deal first
  const maybe = [...looks.filter((l) => l.setPrice), ...looks].filter((l, k, a) => a.indexOf(l) === k).slice(0, 3).map((l) => cardOf(l, byId, shopMap, t, locale));
  const suggest = (
    <section className="grid gap-5">
      <h2 className="wc-h3">{MAYBE[locale]}</h2>
      <div className="wc-grid">{maybe.map((k) => <LookCard key={k.id} c={k} locale={locale} />)}</div>
    </section>
  );
  return <CartView items={items} shops={shops} t={t} locale={locale} deals={deals} suggest={suggest} />;
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // showcase mode: the bag is off; old links land on the saved looks instead of an empty page
  if (!CART_ON) redirect(`/${locale}/saved`);
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-6 py-10">
      <h1 className="wc-h2">{t.cart.title}</h1>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <Bag locale={locale} />
      </Suspense>
    </div>
  );
}
