import type { Locale } from "@/i18n/config";

export type Text = Partial<Record<Locale, string>> & { az?: string };
export type Kind = "top" | "bottom" | "outer" | "dress" | "shoes";
export type Occ = "work" | "school" | "wedding" | "sport" | "casual" | "travel";
export type Band = "hot" | "warm" | "mild" | "cool" | "cold";
export type Season = "summer" | "spring" | "autumn" | "winter";

export interface Shop {
  id: string;
  name: string;
  city: string;
  about: Text;
  delivery: Text;
  demo?: boolean;
  status?: "pending" | "active" | "paused";
  discount?: number; // percent, set by admin
  credits?: number; // garment credits left: 1 is used when a garment goes on sale; only the admin adds more
  creditLog?: { n: number; time: string; by: string; note?: string }[];
  avatars?: ShopAvatar[];
  // showcase mode (5 Dec): how a visitor reaches the shop; every field is optional and shown only when set
  address?: string;
  map?: string; // a maps link; without it the address is searched on the map
  instagram?: string; // handle or link
  tiktok?: string;
  whatsapp?: string; // number
  buyUrl?: string; // the shop's own online payment page; the money goes straight to the shop
}

/** A model the shop added itself (photo stays on this computer). Kids are saved only: kids' clothes come later. */
export interface ShopAvatar { id: string; name: string; who: "f" | "m" | "k"; photo: string; created: string }

export interface Item {
  id: string;
  shop: string;
  kind: Kind;
  gender: "m" | "f";
  name: Text;
  price: number;
  sizes: string[]; // a size with stock 0 is simply not listed
  img: string;
  warmth: number; // 1 (very light) .. 5 (very warm)
  demo?: boolean;
  material?: string;
  video?: string | null; // future: garment on the model in motion
}

export interface Look {
  id: string;
  shop: string;
  gender: "m" | "f";
  occ: Occ[];
  band: Band;
  temp: [number, number];
  season: Season;
  img: string; // the look on our model
  model?: string; // which house model wears it (s28: new faces f4, f5, m4, m5); default = the id prefix (f1-08 -> f1)
  w: number;
  h: number;
  scene: string | null; // set scene (flat-lay) on the shared site background
  items: string[];
  setPrice?: number; // the shop may sell the whole set for less than the sum of its pieces
  why?: Text;
  rank: number; // 0 = newest
  demo?: boolean;
  video?: string | null; // future
}

export interface Catalog {
  demo: boolean;
  shops: Shop[];
  looks: Look[];
  items: Item[];
}

export const OCCS: Occ[] = ["work", "casual", "wedding", "school", "sport", "travel"];
export const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];
export const BAND_OF = (t: number): Band => (t >= 26 ? "hot" : t >= 19 ? "warm" : t >= 13 ? "mild" : t >= 7 ? "cool" : "cold");
export const BAND_WARMTH: Record<Band, number> = { hot: 1, warm: 2, mild: 3, cool: 4, cold: 5 };

const CITY: Record<string, Partial<Record<Locale, string>>> = { "Bakı": { en: "Baku", tr: "Bakü" }, "Gəncə": { en: "Ganja", tr: "Gence" }, "Sumqayıt": { en: "Sumgait" } };
/** Known city names in the reader's language; anything else as the shop wrote it. */
export function cityOf(city: string, locale: Locale): string {
  return CITY[city]?.[locale] ?? city;
}

export function tx(t: Text | undefined, locale: Locale): string {
  if (!t) return "";
  return t[locale] || t.en || t.az || "";
}

export const lookPrice = (look: Look, items: Map<string, Item>) =>
  look.items.reduce((s, id) => s + (items.get(id)?.price ?? 0), 0);

/** Sum of the pieces, the price to pay for the whole set, and the saving in percent (0 when there is none). */
export function setDeal(sum: number, setPrice?: number) {
  const r = (n: number) => Math.round(n * 100) / 100;
  const pay = setPrice && setPrice > 0 && setPrice < sum ? setPrice : sum;
  return { sum: r(sum), pay: r(pay), off: pay < sum ? Math.round((1 - pay / sum) * 100) : 0 };
}

/** the house model who wears a look: its own field, else the id prefix (f1-08 -> f1) */
export const modelOf = (l: { id: string; model?: string }) => l.model ?? l.id.split("-")[0];
