import "server-only";
import type { Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { getCatalog, indexItems } from "./catalog";
import type { Catalog, Shop } from "./types";

/** Everything a store page needs, read once per request. */
export async function storeView(locale: Locale) {
  const raw: Catalog = await getCatalog();
  // sample shop names follow the page language ("Nümunə mağaza A" -> "Sample shop A")
  const sample = { az: "Nümunə mağaza", en: "Sample shop", tr: "Örnek mağaza" }[locale] ?? "Sample shop";
  const c: Catalog = { ...raw, shops: raw.shops.map((s) => (s.name.startsWith("Nümunə mağaza") ? { ...s, name: s.name.replace("Nümunə mağaza", sample) } : s)) };
  const t = getStore(locale);
  const items = indexItems(c.items);
  const shops = new Map<string, Shop>(c.shops.map((s) => [s.id, s]));
  const looks = [...c.looks].sort((a, b) => a.rank - b.rank);
  return { c, t, items, shops, looks };
}
