import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Item, Kind, Look, Shop, ShopAvatar } from "./types";
import demoData from "./demo.json";
const demoShops = () => (demoData as unknown as { shops: Shop[] }).shops;

/**
 * Local mode (WEARCAST_LOCAL=1): everything is kept in files on THIS computer, in full/.local-data (git-ignored).
 * Shop photos never go to public/ or to the internet. The model worker (ml-plan/work/site_worker.py) reads and
 * writes the same files. Production (no WEARCAST_LOCAL) uses Supabase tables from 0006_shops.sql, not connected yet.
 */
export const LOCAL = process.env.WEARCAST_LOCAL === "1";
export const DATA_DIR = path.join(process.cwd(), ".local-data");
const UP = path.join(DATA_DIR, "uploads");

export type UploadStatus =
  | "checking" // the system reads the photos and writes the garment info
  | "making" // the picture on the model is being made (local model)
  | "lab" // our quality check in the Lab
  | "shop_review" // the shop approves the result
  | "on_sale"
  | "rejected"
  | "need_photo";

export interface UploadRecord {
  id: string;
  shop: string;
  set: string; // one "Dəst yüklə" batch = one look
  setName: string;
  kind?: Kind;
  gender?: "m" | "f";
  name?: string;
  price: number;
  sizes: Record<string, number>;
  material?: string;
  photos: { front: string; back?: string; detail?: string };
  status: UploadStatus;
  info?: Record<string, unknown>; // written by the system (worker)
  unsure?: string[]; // fields the system is not sure about: the only things the shop is asked
  result?: { look?: string; cut?: string; scene?: string; checks?: Record<string, unknown> };
  reason?: string;
  by: "shop" | "team";
  history: { status: string; time: string; by: string; note?: string }[];
  created: string;
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

// one write at a time per file, each through its own temp file: two requests at once never clash
const queue = new Map<string, Promise<void>>();
let seq = 0;
async function writeJson(file: string, data: unknown) {
  const run = async () => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${++seq}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 1), "utf8");
    await fs.rename(tmp, file);
  };
  const next = (queue.get(file) ?? Promise.resolve()).then(run, run);
  queue.set(file, next.catch(() => {}));
  return next;
}
/** Read, change and write one file inside the same queue, so counters never lose an update. */
async function updateJson<T>(file: string, fallback: T, fn: (v: T) => T | Promise<T>) {
  const run = async () => {
    const v = await fn(await readJson<T>(file, fallback));
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${++seq}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(v, null, 1), "utf8");
    await fs.rename(tmp, file);
  };
  const next = (queue.get(file) ?? Promise.resolve()).then(run, run);
  queue.set(file, next.catch(() => {}));
  return next;
}

export const now = () => new Date().toISOString();
export const newId = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- shops (created by the admin after the shop contacted us) ----------
const SHOPS = path.join(DATA_DIR, "shops.json");
export const listShops = () => readJson<Shop[]>(SHOPS, []);
export async function saveShop(shop: Partial<Shop> & { id: string }) {
  const all = await listShops();
  const i = all.findIndex((s) => s.id === shop.id);
  if (i >= 0) all[i] = { ...all[i], ...shop };
  else all.push(shop as Shop);
  await writeJson(SHOPS, all);
}

/** Shop state with defaults: demo shops start active with 10 credits, new shops wait for the admin with 0. */
export async function shopState(id: string): Promise<(Shop & { credits: number; status: NonNullable<Shop["status"]> }) | null> {
  const demo = demoShops().find((s) => s.id === id);
  const own = (await listShops()).find((s) => s.id === id);
  if (!demo && !own) return null;
  const s = { ...(demo ?? {}), ...(own ?? {}), ...(demo ? { name: demo.name } : {}) } as Shop;
  return { ...s, status: s.status ?? (demo ? "active" : "pending"), credits: s.credits ?? (demo ? 10 : 0) };
}

/** Credits not yet tied to a garment: balance minus garments still on their way (not on sale, not rejected). */
export async function freeCredits(id: string) {
  const s = await shopState(id);
  if (!s) return 0;
  const busy = (await listUploads(id)).filter((u) => u.status !== "on_sale" && u.status !== "rejected").length;
  return Math.max(0, s.credits - busy);
}

export async function addCredits(id: string, n: number, by: string, note?: string) {
  const s = await shopState(id);
  if (!s) return;
  const credits = Math.max(0, s.credits + n);
  await saveShop({ id, credits, status: s.status, creditLog: [...(s.creditLog ?? []), { n, time: now(), by, ...(note ? { note } : {}) }] });
}

export const AV_DIR = path.join(DATA_DIR, "avatars");
export async function addAvatar(shop: string, a: ShopAvatar) {
  const s = await shopState(shop);
  if (!s) return;
  await saveShop({ id: shop, status: s.status, credits: s.credits, avatars: [...(s.avatars ?? []), a] });
}

// ---------- sets: built by the shop from its own garments ----------
export interface ShopSet {
  id: string;
  shop: string;
  name: string;
  items: string[]; // upload ids
  setPrice?: number; // optional set price, lower than the sum
  avatar?: string; // the shop's own avatar id, or empty for the house model
  status: "making" | "lab" | "on_sale" | "rejected";
  result?: { look?: string; scene?: string; checks?: Record<string, unknown> };
  reason?: string;
  created: string;
}
const SETS = path.join(DATA_DIR, "sets.json");
export const listSets = async (shop?: string) => (await readJson<ShopSet[]>(SETS, [])).filter((s) => !shop || s.shop === shop);
export async function saveSet(set: ShopSet) {
  const all = await readJson<ShopSet[]>(SETS, []);
  const i = all.findIndex((s) => s.id === set.id);
  if (i >= 0) all[i] = set;
  else all.unshift(set);
  await writeJson(SETS, all);
}
export const setDir = (id: string) => path.join(DATA_DIR, "sets", safe(id));

// ---------- uploads ----------
export async function listUploads(shop?: string): Promise<UploadRecord[]> {
  let dirs: string[] = [];
  try {
    dirs = await fs.readdir(UP);
  } catch {
    return [];
  }
  const recs = await Promise.all(dirs.map((d) => readJson<UploadRecord | null>(path.join(UP, d, "record.json"), null)));
  return recs.filter((r): r is UploadRecord => !!r && (!shop || r.shop === shop)).sort((a, b) => b.created.localeCompare(a.created));
}
export const getUpload = (id: string) => readJson<UploadRecord | null>(path.join(UP, safe(id), "record.json"), null);
export const saveUpload = (r: UploadRecord) => writeJson(path.join(UP, safe(r.id), "record.json"), r);
export const uploadDir = (id: string) => path.join(UP, safe(id));
export function safe(id: string) {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}

export async function setStatus(r: UploadRecord, status: UploadStatus, by: string, note?: string) {
  r.status = status;
  if (note && (status === "rejected" || status === "need_photo")) r.reason = note;
  r.history.push({ status, time: now(), by, note });
  await saveUpload(r);
}

// ---------- orders (the cart sends an order to the shop; no payment on the site) ----------
export interface Order {
  id: string;
  shop: string;
  lines: { item: string; name: string; size: string; price: number; qty: number }[];
  contact: { name: string; phone: string; note?: string };
  status: "new" | "seen" | "done";
  created: string;
  discount?: number; // set discount in ₼ (recomputed on the server)
}
const ORDERS = path.join(DATA_DIR, "orders.json");
export const listOrders = () => readJson<Order[]>(ORDERS, []);
export async function addOrder(o: Order) {
  const all = await listOrders();
  all.unshift(o);
  await writeJson(ORDERS, all);
}
export async function saveOrders(all: Order[]) {
  await writeJson(ORDERS, all);
}

// ---------- what reaches the catalogue ----------
export async function localCatalogAdditions(): Promise<{ shops: Shop[]; looks: Look[]; items: Item[] }> {
  if (!LOCAL) return { shops: [], looks: [], items: [] };
  const [shops, ups] = await Promise.all([listShops(), listUploads()]);
  const sale = ups.filter((u) => u.status === "on_sale" && u.result?.cut && (u.set.startsWith("one-") || u.result?.look));
  const sets = (await listSets()).filter((s) => s.status === "on_sale" && s.result?.look);
  const items: Item[] = sale.map((u) => ({
    id: `u-${u.id}`,
    shop: u.shop,
    kind: u.kind ?? "top",
    gender: u.gender ?? "m",
    name: { az: u.name ?? u.setName, en: u.name ?? u.setName, tr: u.name ?? u.setName },
    price: u.price,
    sizes: Object.entries(u.sizes).filter(([, n]) => n > 0).map(([s]) => s),
    img: `/api/local-img?p=${encodeURIComponent(`${u.id}/${u.result!.cut}`)}`,
    warmth: Number(u.info?.warmth ?? 3),
    material: u.material,
  }));
  const bySet = new Map<string, UploadRecord[]>();
  for (const u of sale) if (!u.set.startsWith("one-")) bySet.set(u.set, [...(bySet.get(u.set) ?? []), u]);
  const looks: Look[] = [...bySet.values()].map((us, i) => {
    const main = us.find((u) => u.result?.look) ?? us[0];
    const occ = (main.info?.occasions as Look["occ"]) ?? ["casual"];
    return {
      id: `u-${main.set}`,
      shop: main.shop,
      gender: main.gender ?? "m",
      occ,
      band: (main.info?.band as Look["band"]) ?? "mild",
      temp: [12, 22],
      season: (main.info?.season as Look["season"]) ?? "spring",
      img: `/api/local-img?p=${encodeURIComponent(`${main.id}/${main.result!.look}`)}`,
      w: 896,
      h: 1400,
      scene: main.result?.scene ? `/api/local-img?p=${encodeURIComponent(`${main.id}/${main.result.scene}`)}` : null,
      items: us.map((u) => `u-${u.id}`),
      rank: -1 - i,
    };
  });
  const onSale = new Set(sale.map((u) => u.id));
  sets.forEach((s, i) => {
    if (!s.items.every((id) => onSale.has(id))) return; // a set is sold only while all its garments are
    const us = sale.filter((u) => s.items.includes(u.id));
    const main = us[0];
    looks.push({
      id: `set-${s.id}`,
      shop: s.shop,
      gender: main?.gender ?? "m",
      occ: (main?.info?.occasions as Look["occ"]) ?? ["casual"],
      band: (main?.info?.band as Look["band"]) ?? "mild",
      temp: [12, 22],
      season: (main?.info?.season as Look["season"]) ?? "spring",
      img: `/api/local-img?set=${encodeURIComponent(s.id)}&f=${s.result!.look}`,
      w: 896,
      h: 1400,
      scene: s.result?.scene ? `/api/local-img?set=${encodeURIComponent(s.id)}&f=${s.result.scene}` : null,
      items: s.items.map((id) => `u-${id}`),
      rank: -100 - i,
      ...(s.setPrice ? { setPrice: s.setPrice } : {}),
    });
  });
  return { shops, looks, items };
}

// ---------- showcase mode: discount codes and simple shop statistics (5 Dec) ----------
export interface CodeRecord { code: string; shop: string; created: string; used?: string; looks?: string[] }
const CODES = path.join(DATA_DIR, "codes.json");
export const listCodes = async (shop?: string) => (await readJson<CodeRecord[]>(CODES, [])).filter((c) => !shop || c.shop === shop);

/** One code per visitor and shop: WC- and four digits, never reused across shops. */
export async function issueCode(shop: string, looks: string[] = []): Promise<CodeRecord> {
  let rec: CodeRecord | null = null;
  await updateJson<CodeRecord[]>(CODES, [], (all) => {
    const taken = new Set(all.map((c) => c.code));
    let code = "";
    for (let i = 0; i < 50 && (!code || taken.has(code)); i++) code = `WC-${String(1000 + Math.floor(Math.random() * 9000))}`;
    if (taken.has(code)) code = `WC-${Date.now().toString(36).slice(-5).toUpperCase()}`;
    rec = { code, shop, created: now(), looks: looks.slice(0, 20) };
    return [rec, ...all];
  });
  return rec!;
}

export async function redeemCode(shop: string, code: string, mark: boolean): Promise<"ok" | "used" | "bad"> {
  let out: "ok" | "used" | "bad" = "bad";
  await updateJson<CodeRecord[]>(CODES, [], (all) => {
    const c = all.find((x) => x.code === code.trim().toUpperCase() && x.shop === shop);
    if (!c) out = "bad";
    else if (c.used) out = "used";
    else {
      out = "ok";
      if (mark) c.used = now();
    }
    return all;
  });
  return out;
}

export type StatKind = "view" | "save" | "code";
interface StatEvent { k: StatKind; shop: string; look?: string; t: string }
const STATS = path.join(DATA_DIR, "stats.json");
export async function addStat(k: StatKind, shop: string, look?: string) {
  await updateJson<StatEvent[]>(STATS, [], (all) => [...all, { k, shop, ...(look ? { look } : {}), t: now() }].slice(-20000));
}
export async function shopStats(shop: string, days = 30) {
  const since = Date.now() - days * 864e5;
  const ev = (await readJson<StatEvent[]>(STATS, [])).filter((e) => e.shop === shop && Date.parse(e.t) >= since);
  const codes = (await listCodes(shop)).filter((c) => Date.parse(c.created) >= since);
  return {
    views: ev.filter((e) => e.k === "view").length,
    saves: ev.filter((e) => e.k === "save").length,
    issued: codes.length,
    redeemed: codes.filter((c) => c.used).length,
    /** views per day for the last 14 days, oldest first */
    daily: Array.from({ length: 14 }, (_, i) => {
      const end = Date.now() - (13 - i) * 864e5;
      return ev.filter((e) => e.k === "view" && Date.parse(e.t) > end - 864e5 && Date.parse(e.t) <= end).length;
    }),
  };
}
