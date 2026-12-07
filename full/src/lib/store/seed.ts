import type { Locale } from "@/i18n/config";
import type { OwnItem, OwnLook } from "@/components/store/state";
import { tx, type Catalog } from "./types";
import { HIDDEN_ITEMS } from "./catalog";

/** Temporary demo wardrobe (flagged demo): a few flawless looks made with our own model, so the page does not
 *  open empty. Removed before publishing together with demo.json. */
const DEMO_LOOKS = ["m2-09", "m1-01", "f2-01", "f2-02", "f2-14", "f1-15"]; // 7 Dec owner: m2-12, m2-06 hidden // 6 Dec: m3-06, m3-10, f1-04, f1-14 hidden (face flaws)

export function wardrobeSeed(c: Catalog, locale: Locale): { items: OwnItem[]; looks: OwnLook[]; who: Record<string, { gender: "m" | "f"; kind: OwnItem["kind"] }> } {
  const byId = new Map(c.items.map((i) => [i.id, i]));
  const looks = c.looks.filter((l) => DEMO_LOOKS.includes(l.id));
  const items = new Map<string, OwnItem>();
  for (const l of looks)
    for (const id of l.items) {
      const it = byId.get(id);
      if (it) items.set(id, { id, name: tx(it.name, locale), kind: it.kind, img: it.img, warmth: it.warmth, from: it.shop, demo: true, gender: it.gender });
    }
  return {
    who: Object.fromEntries(c.items.filter((i) => !HIDDEN_ITEMS.has(i.id)).map((i) => [i.id, { gender: i.gender, kind: i.kind }])),
    items: [...items.values()],
    looks: looks.map((l) => ({ id: l.id, items: l.items, img: l.img, scene: l.scene, from: l.shop, demo: true, warmth: { hot: 1, warm: 2, mild: 3, cool: 4, cold: 5 }[l.band] })),
  };
}
