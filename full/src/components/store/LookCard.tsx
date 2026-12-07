import type { Locale } from "@/i18n/config";
import { kindName, type StoreDict } from "@/i18n/store";
import { setDeal, tx, type Item, type Look, type Shop, type Text, modelOf } from "@/lib/store/types";
import QuickCard from "./QuickCard";

export interface CardPiece { id: string; name: Text; kind: string; k: Item["kind"]; price: number; img: string; sizes: string[] }
export interface CardLook { id: string; shop: string; model: string; img: string; scene: string | null; title: string; sub: string; price: number; was?: number; off?: number; demo?: boolean; pieces?: CardPiece[]; wx?: string }

const LEAD: Item["kind"][] = ["dress", "outer", "top", "bottom", "shoes"];

/** The weather a set is made for, as a short badge: "28°+", "13-19°", "≤5°". */
export function wxOf(t: Look["temp"] | undefined): string | undefined {
  if (!t) return undefined;
  const [a, b] = t;
  if (b >= 40) return `${a}°+`;
  if (a <= -10) return `≤${b}°`;
  return `${a}-${b}°`;
}

/** A look is named after the two pieces that carry it (the dress, else the coat, else the top, with its partner); occasion and season go beside it. */
export function cardOf(l: Look, items: Map<string, Item>, shops: Map<string, Shop>, t: StoreDict, locale: Locale): CardLook {
  const d = setDeal(l.items.reduce((s, id) => s + (items.get(id)?.price ?? 0), 0), l.setPrice);
  const pieces = l.items.flatMap((id) => {
    const i = items.get(id);
    return i ? [{ id: i.id, name: i.name, kind: kindName(t, i.kind, i.gender), k: i.kind, price: i.price, img: i.img, sizes: i.sizes }] : [];
  });
  const tag = `${t.occ[l.occ[0] ?? "casual"]} · ${t.season[l.season]}`;
  const own = l.items.map((id) => items.get(id)).filter((i): i is Item => !!i);
  const lead = LEAD.map((k) => own.find((i) => i.kind === k)).find(Boolean);
  // a set is named by its two main pieces ("navy polo and beige chinos"); shoes never name a set
  const NEXT: Record<string, Item["kind"][]> = { dress: ["outer"], outer: ["bottom", "dress", "top"], top: ["bottom"], bottom: ["top"] };
  const second = lead ? (NEXT[lead.kind] ?? []).map((k) => own.find((i) => i.kind === k && i !== lead)).find(Boolean) : undefined;
  const low = (x: string) => x.charAt(0).toLocaleLowerCase(locale === "en" ? "en" : locale === "tr" ? "tr" : "az") + x.slice(1);
  const AND: Record<Locale, string> = { az: "və", en: "and", tr: "ve" };
  const name = lead ? (second ? `${tx(lead.name, locale)} ${AND[locale]} ${low(tx(second.name, locale))}` : tx(lead.name, locale)) : tag;
  return {
    id: l.id,
    shop: l.shop,
    model: modelOf(l),
    img: l.img,
    scene: l.scene,
    title: name,
    sub: `${lead ? `${tag} · ` : ""}${shops.get(l.shop)?.name ?? ""} · ${l.items.length} ${t.look.items}`,
    price: d.pay,
    ...(d.off ? { was: d.sum, off: d.off } : {}),
    demo: l.demo,
    pieces,
    wx: wxOf(l.temp),
  };
}

/** One look in the grid. A plain click or tap opens a quick window (two pictures to swipe, pieces, prices, sizes); the full page is one step further. */
export default function LookCard({ c, locale, eager = false, wide = false }: { c: CardLook; locale: Locale; eager?: boolean; wide?: boolean }) {
  return <QuickCard c={c} locale={locale} eager={eager} wide={wide} />;
}
