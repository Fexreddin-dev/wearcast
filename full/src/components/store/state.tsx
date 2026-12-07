"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Bag and wardrobe are kept on this device (localStorage) so a visitor can use them without an account.
 * Signed-in sync to Supabase comes with 0006_shops.sql (not connected yet).
 */
export interface BagLine { item: string; size: string; qty: number; look?: string }
export interface OwnItem { id: string; name: string; kind: "top" | "bottom" | "outer" | "dress" | "shoes"; img: string; warmth: number; from?: string; demo?: boolean; gender?: "m" | "f" | "u" }
export interface OwnLook { id: string; items: string[]; img?: string; scene?: string | null; from?: string; demo?: boolean; warmth?: number; name?: string }

interface State {
  ready: boolean;
  bag: BagLine[];
  addToBag: (l: BagLine) => void;
  removeFromBag: (item: string, size: string) => void;
  setSize: (item: string, oldSize: string, size: string) => void;
  clearShop: (items: string[]) => void;
  items: OwnItem[];
  looks: OwnLook[];
  addItem: (i: OwnItem) => void;
  removeItem: (id: string) => void;
  addLook: (l: OwnLook) => void;
  removeLook: (id: string) => void;
  toast: (s: string) => void;
  // showcase mode: saved looks (one look = one shop) and one WearCast code per shop
  saved: SavedLook[];
  isSaved: (id: string) => boolean;
  toggleSave: (l: SavedLook) => boolean;
  codes: Record<string, string>;
  getCode: (shop: string) => Promise<string | null>;
}
export interface SavedLook { id: string; shop: string; at?: string }

const Ctx = createContext<State | null>(null);
const K = { bag: "wc-bag", items: "wc-own-items", looks: "wc-own-looks", seeded: "wc-own-seeded", saved: "wc-saved", codes: "wc-codes" };

/** Anonymous counter for the shop statistics; never blocks the page. */
export function track(k: "view" | "save", shop: string, look?: string) {
  try {
    void fetch("/api/store/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ k, shop, look }), keepalive: true }).catch(() => {});
  } catch {
    /* offline */
  }
}

function load<T>(k: string, f: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : f;
  } catch {
    return f;
  }
}
function keep(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

export function StoreProvider({ children, seed }: { children: ReactNode; seed: { items: OwnItem[]; looks: OwnLook[]; who?: Record<string, { gender: "m" | "f"; kind: OwnItem["kind"] }> } }) {
  const [ready, setReady] = useState(false);
  const [bag, setBag] = useState<BagLine[]>([]);
  // 7 Dec (jury r3, LCP): the first render already holds the demo wardrobe, so its pictures come with the server HTML;
  // the device's own wardrobe replaces it right after hydration (for a first visit it is the same content)
  const [items, setItems] = useState<OwnItem[]>(seed.items);
  const [looks, setLooks] = useState<OwnLook[]>(seed.looks);
  const [msg, setMsg] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedLook[]>([]);
  const [codes, setCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    // Read the device storage once after hydration (server and first client render stay identical).
    // 7 Dec: demo pieces and looks taken off the site later also leave a wardrobe seeded earlier on this device
    const seedIt = new Set(seed.items.map((i) => i.id)), seedLk = new Set(seed.looks.map((l) => l.id));
    let it = load<OwnItem[]>(K.items, []).filter((i) => !i.demo || seedIt.has(i.id));
    let lk = load<OwnLook[]>(K.looks, []).filter((l) => !l.demo || seedLk.has(l.id));
    if (!load<boolean>(K.seeded, false)) {
      // temporary demo content, flagged demo (removed before publishing)
      it = [...seed.items, ...it];
      lk = [...seed.looks, ...lk];
      keep(K.seeded, true);
      // written now too: in development React runs this effect twice, and the second run must read the seeded list
      keep(K.items, it);
      keep(K.looks, lk);
    }
    // pieces saved before garments had a side (men / women) or a corrected type: fill them from the catalogue
    if (seed.who) it = it.map((i) => (seed.who![i.id] ? { ...i, gender: i.gender ?? seed.who![i.id].gender, kind: seed.who![i.id].kind } : i));
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of device storage */
    setBag(load<BagLine[]>(K.bag, []));
    setSaved(load<SavedLook[]>(K.saved, []));
    setCodes(load<Record<string, string>>(K.codes, {}));
    setItems(it);
    setLooks(lk);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [seed]);

  useEffect(() => { if (ready) keep(K.bag, bag); }, [bag, ready]);
  useEffect(() => { if (ready) keep(K.items, items); }, [items, ready]);
  useEffect(() => { if (ready) keep(K.looks, looks); }, [looks, ready]);
  useEffect(() => { if (ready) keep(K.saved, saved); }, [saved, ready]);
  useEffect(() => { if (ready) keep(K.codes, codes); }, [codes, ready]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);

  const addToBag = useCallback((l: BagLine) => {
    setBag((b) => {
      const i = b.findIndex((x) => x.item === l.item && x.size === l.size);
      if (i >= 0) return b.map((x, k) => (k === i ? { ...x, qty: x.qty + l.qty } : x));
      return [...b, l];
    });
  }, []);
  const removeFromBag = useCallback((item: string, size: string) => setBag((b) => b.filter((x) => !(x.item === item && x.size === size))), []);
  const setSize = useCallback((item: string, oldSize: string, size: string) => setBag((b) => b.map((x) => (x.item === item && x.size === oldSize ? { ...x, size } : x))), []);
  const clearShop = useCallback((ids: string[]) => setBag((b) => b.filter((x) => !ids.includes(x.item))), []);
  const addItem = useCallback((i: OwnItem) => setItems((s) => (s.some((x) => x.id === i.id) ? s : [i, ...s])), []);
  const removeItem = useCallback((id: string) => setItems((s) => s.filter((x) => x.id !== id)), []);
  const addLook = useCallback((l: OwnLook) => setLooks((s) => (s.some((x) => x.id === l.id) ? s : [l, ...s])), []);
  const removeLook = useCallback((id: string) => setLooks((s) => s.filter((x) => x.id !== id)), []);

  const isSaved = useCallback((id: string) => saved.some((x) => x.id === id), [saved]);
  const toggleSave = useCallback((l: SavedLook) => {
    const on = !saved.some((x) => x.id === l.id);
    setSaved((s) => (on ? [{ ...l, at: new Date().toISOString() }, ...s.filter((x) => x.id !== l.id)] : s.filter((x) => x.id !== l.id)));
    if (on) track("save", l.shop, l.id);
    return on;
  }, [saved]);
  const getCode = useCallback(async (shop: string) => {
    if (codes[shop]) return codes[shop];
    try {
      const r = await fetch("/api/store/code", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shop, looks: saved.filter((x) => x.shop === shop).map((x) => x.id) }) });
      const j = (await r.json()) as { code?: string };
      if (!r.ok || !j.code) return null;
      setCodes((c) => ({ ...c, [shop]: j.code! }));
      return j.code;
    } catch {
      return null;
    }
  }, [codes, saved]);

  const value = useMemo<State>(
    () => ({ ready, bag, addToBag, removeFromBag, setSize, clearShop, items, looks, addItem, removeItem, addLook, removeLook, toast: setMsg, saved, isSaved, toggleSave, codes, getCode }),
    [ready, bag, addToBag, removeFromBag, setSize, clearShop, items, looks, addItem, removeItem, addLook, removeLook, saved, isSaved, toggleSave, codes, getCode],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite">{msg && <div className="wc-toast" role="status">{msg}</div>}</div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("StoreProvider missing");
  return v;
}

export function SavedCount() {
  const { saved, ready } = useStore();
  return ready && saved.length > 0 ? <span className="wc-badge">{saved.length}</span> : null;
}

export function BagCount() {
  const { bag, ready } = useStore();
  const n = bag.reduce((s, l) => s + l.qty, 0);
  return ready && n > 0 ? <span className="wc-badge">{n}</span> : null;
}
