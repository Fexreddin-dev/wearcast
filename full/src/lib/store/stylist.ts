/**
 * The free stylist: plain rules, no paid service. It only ever picks clothes that really exist (the visitor's
 * wardrobe or the shops). A smarter answer can be plugged in later through `smartHook` without changing pages.
 */
import { OCCS, type Kind, type Occ } from "./types";

export type Who = "m" | "f" | "u";
export interface SItem { id: string; kind: Kind | "outer"; warmth: number; name: string; img: string; from?: string; gender?: Who; price?: number }
export interface SLook { id: string; items: string[]; occ?: Occ[]; warmth?: number; img?: string; scene?: string | null; shop?: string; price?: number; gender?: "m" | "f" }
export interface Combo { key: string; items: SItem[]; warmth: number; gender: Who }

const TOPS = new Set(["top", "outer"]);
/** Men's and women's pieces never meet in one look; unisex goes with both. A piece with no tag counts as unisex. */
export const sameWho = (a?: Who, b?: Who) => !a || !b || a === "u" || b === "u" || a === b;
const whoOf = (xs: SItem[]): Who => xs.find((i) => i.gender && i.gender !== "u")?.gender ?? "u";

/** Top+bottom pairs (and dresses) of one gender, shoes added when they fit. Few and different: every top, bottom
 *  and dress is used once at most, so the list never repeats the same white shirt. Best warmth match first. */
export function combos(items: SItem[], max = 12): Combo[] {
  const tops = items.filter((i) => TOPS.has(i.kind));
  const bottoms = items.filter((i) => i.kind === "bottom");
  const dresses = items.filter((i) => i.kind === "dress");
  const shoes = items.filter((i) => i.kind === "shoes");
  const all: Combo[] = [];
  for (const t of tops)
    for (const b of bottoms) {
      if (!sameWho(t.gender, b.gender)) continue;
      if (Math.abs(t.warmth - b.warmth) > 2) continue; // a winter coat with summer shorts is never suggested
      const w = (t.warmth + b.warmth) / 2;
      const who = whoOf([t, b]);
      const s = nearest(shoes.filter((x) => sameWho(x.gender, who)), w);
      all.push({ key: [t.id, b.id, s?.id].filter(Boolean).join("+"), items: [t, b, ...(s ? [s] : [])], warmth: w, gender: who });
    }
  for (const d of dresses) {
    const s = nearest(shoes.filter((x) => sameWho(x.gender, d.gender)), d.warmth);
    all.push({ key: [d.id, s?.id].filter(Boolean).join("+"), items: [d, ...(s ? [s] : [])], warmth: d.warmth, gender: d.gender ?? "u" });
  }
  all.sort((a, b) => spread(a) - spread(b));
  // greedy: a garment (not shoes) appears in one look only; then alternate men / women so both are seen
  const used = new Set<string>();
  const pick: Combo[] = [];
  for (const c of all) {
    const main = c.items.filter((i) => i.kind !== "shoes");
    if (main.some((i) => used.has(i.id))) continue;
    main.forEach((i) => used.add(i.id));
    pick.push(c);
  }
  const m = pick.filter((c) => c.gender === "m"), f = pick.filter((c) => c.gender !== "m");
  const out: Combo[] = [];
  for (let k = 0; out.length < Math.min(max, pick.length); k++) {
    if (m[k]) out.push(m[k]);
    if (f[k] && out.length < max) out.push(f[k]);
  }
  return out;
}
const spread = (c: Combo) => Math.max(...c.items.map((i) => i.warmth)) - Math.min(...c.items.map((i) => i.warmth));
const nearest = (xs: SItem[], w: number) => [...xs].sort((a, b) => Math.abs(a.warmth - w) - Math.abs(b.warmth - w))[0];

/** Temperature (°C) to the warmth scale used on garments: 1 very light .. 5 very warm. */
export const warmthFor = (t: number) => (t >= 26 ? 1 : t >= 19 ? 2 : t >= 13 ? 3 : t >= 7 ? 4 : 5);

const OCC_WORDS: Record<Occ, string[]> = {
  work: ["iş", "ofis", "work", "office", "meeting", "görüş", "toplantı"],
  school: ["universitet", "məktəb", "dərs", "university", "school", "class", "okul", "üniversite"],
  wedding: ["toy", "ziyafət", "nişan", "wedding", "party", "dinner", "düğün", "davet", "parti"],
  sport: ["idman", "zal", "qaçış", "sport", "gym", "run", "spor"],
  casual: ["gəzinti", "gəzməyə", "kafe", "walk", "casual", "coffee", "gezinti", "kafe"],
  travel: ["səyahət", "yol", "travel", "trip", "flight", "seyahat", "tatil"],
};
const KIND_WORDS: Record<string, Kind | "outer"> = {
  köynək: "top", sviter: "top", bluz: "top", "t-shirt": "top", shirt: "top", sweater: "top", blouse: "top", gömlek: "top", kazak: "top",
  palto: "outer", pencək: "outer", gödəkcə: "outer", coat: "outer", jacket: "outer", blazer: "outer", ceket: "outer", mont: "outer",
  şalvar: "bottom", cins: "bottom", ətək: "bottom", pants: "bottom", jeans: "bottom", skirt: "bottom", trousers: "bottom", pantolon: "bottom", etek: "bottom",
  don: "dress", dress: "dress", elbise: "dress", ayaqqabı: "shoes", shoes: "shoes", sneakers: "shoes", ayakkabı: "shoes",
};

/** Reads the free-text question: which place, which garment type. */
export function parseQuery(q: string): { occ?: Occ; kind?: Kind | "outer" } {
  const s = q.toLocaleLowerCase();
  const occ = OCCS.find((o) => OCC_WORDS[o].some((w) => s.includes(w)));
  const kind = Object.entries(KIND_WORDS).find(([w]) => s.includes(w))?.[1];
  return { occ, kind };
}

/** What goes with this garment? Pairs from the wardrobe, single shop pieces that complete it, and shop looks.
 *  Everything stays on the garment's side (men / women). */
export function withThis(base: SItem | undefined, wardrobe: SItem[], shopLooks: SLook[], shopItems: Map<string, SItem>, occ?: Occ) {
  const need = !base ? null : TOPS.has(base.kind) ? "bottom" : base.kind === "bottom" ? "top" : base.kind === "dress" ? "shoes" : "any";
  const fits = (i: SItem) => !base || need === "any" || (need === "top" ? TOPS.has(i.kind) : i.kind === need);
  const close = (i: SItem) => !base || Math.abs(i.warmth - base.warmth) <= 1;
  const who = (i: SItem) => !base || sameWho(i.gender, base.gender);
  const own = wardrobe.filter(who);
  const mine = combos(base ? [base, ...own.filter((i) => i.id !== base.id && fits(i) && close(i)), ...own.filter((i) => i.kind === "shoes")] : own, 6).filter(
    (c) => !base || c.items.some((i) => i.id === base.id),
  );
  const looks = shopLooks
    .filter((l) => !occ || l.occ?.includes(occ))
    .filter((l) => !base || !base.gender || base.gender === "u" || !l.gender || l.gender === base.gender)
    .map((l) => ({ l, hit: l.items.map((id) => shopItems.get(id)).filter((i): i is SItem => !!i && fits(i) && close(i) && who(i)) }))
    .filter((x) => x.hit.length > 0)
    .sort((a, b) => b.hit.length - a.hit.length)
    .slice(0, 4);
  const pieces = base
    ? [...shopItems.values()].filter((i) => i.id !== base.id && fits(i) && close(i) && who(i) && i.kind !== "shoes").slice(0, 8)
    : [];
  return { mine, shops: looks, pieces };
}

/** Future: a smarter answer (kept off; the site never calls a paid service without the owner's decision). */
export const smartHook: null | ((q: string) => Promise<string[]>) = null;
