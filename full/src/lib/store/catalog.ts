import "server-only";
import demo from "./demo.json";
import type { Catalog, Item, Look, Shop } from "./types";
import { connection } from "next/server";
import { LOCAL, localCatalogAdditions } from "./local";
import { CART_ON } from "./mode";

/** Only the shipped demo content: static, safe to use in the layout. */
const HIDDEN_MODELS = ["f3"];
/** 6 Dec night (owner's list): sets whose face has a flaw are taken off every list; the files stay on disk. */
export const HIDDEN_LOOKS = new Set(["f1-04", "f1-08", "f1-14", "m3-05", "m3-10", "m3-11", "m2-15",
  // found at 3x the same night: square cut beside the jaw (m3-06, m3-01), skin-coloured stains on the shoulders (m2-11)
  "m3-06", "m3-01", "m2-11",
  // round-1 critic: hard tone seam across the trousers at mid-thigh
  "f1-11",
  // 7 Dec round-2 critic: the model wears a matte navy puffer and chinos, the set is a glossy black puffer and corduroy
  "m2-13",
  // 7 Dec round-3 critic + 2x check: warped stripes and a dark smear under a pocket the set does not have (m2-05);
  // the coat has a collar and the boots no heel, unlike the set (f2-13)
  "m2-05", "f2-13",
  // 7 Dec owner: the cream knit dress goes from everywhere (f1-10); white fringe at the man's collar and neck (m2-12)
  "f1-10", "m2-12",
  // same white fringe beside the collar as m2-12
  "m2-06",
  // 7 Dec owner: royal blue shirt with sand linen trousers, the two colours do not go together
  "m2-02",
  // 7 Dec owner video: in the linen set the man's face is long and unlike his own face (the default and leather looks are right)
  "m1-01"]);
// 7 Dec owner: garments taken off the site everywhere (shop page, stylist, wardrobe); the files stay on disk
export const HIDDEN_ITEMS = new Set(["d-woman-knitdress"]);
const hidden = (id: string) => HIDDEN_LOOKS.has(id) || HIDDEN_MODELS.some((m) => id.startsWith(m + "-"));

export const demoCatalog = () => demo as unknown as Catalog;
/** The demo catalogue without the hidden sets (for pages that read it directly). */
export const shownDemoLooks = () => demoCatalog().looks.filter((l) => !hidden(l.id));

/**
 * The catalogue the visitor sees: the temporary demo content (flagged demo, removed before publishing with
 * `python ml-plan/work/site_demo_export.py --remove`) plus, in local mode, garments that went through the
 * whole upload -> worker -> Lab -> shop approval road. In production the same shape comes from Supabase
 * (supabase/migrations/0006_shops.sql), not connected yet.
 */
export async function getCatalog(): Promise<Catalog> {
  if (LOCAL) await connection(); // local uploads change at runtime: read per request (inside <Suspense>)
  const base = demo as unknown as Catalog;
  const extra = await localCatalogAdditions();
  const over = new Map(extra.shops.map((s) => [s.id, s]));
  const shops: Shop[] = [
    ...base.shops.map((b) => ({ ...b, ...(over.get(b.id) ?? {}), name: b.name, about: b.about })),
    ...extra.shops.filter((s) => !base.shops.some((b) => b.id === s.id) && s.name),
  ];
  const paused = new Set(shops.filter((s) => s.status === "paused").map((s) => s.id));
  // owner (2 Dec): house models must look local; the f3 model is kept on disk but not shown
  const looks: Look[] = [...extra.looks, ...base.looks].filter((l) => !paused.has(l.shop) && !hidden(l.id));
  const items: Item[] = [...base.items, ...extra.items].filter((i) => !paused.has(i.shop) && !HIDDEN_ITEMS.has(i.id)).map((i) => ({ ...i }));
  const disc = new Map(shops.map((s) => [s.id, s.discount ?? 0]));
  // showcase mode: prices stay the shop's own; the discount is given in the shop with a WearCast code
  if (CART_ON) for (const it of items) {
    const d = disc.get(it.shop) ?? 0;
    if (d > 0) it.price = Math.round(it.price * (100 - d)) / 100;
  }
  return { demo: base.demo, shops: shops.filter((s) => !paused.has(s.id)), looks, items };
}

export function indexItems(items: Item[]) {
  return new Map(items.map((i) => [i.id, i]));
}
