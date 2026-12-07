"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import { useStore } from "./state";
import { bagSaving, type Deal } from "@/lib/store/deals";
import { itemSet } from "@/lib/store/img";
import type { ReactNode } from "react";

export interface CartItem { id: string; name: string; price: number; img: string; shop: string; sizes: string[] }

/** The bag, grouped by shop. Each shop gets its own order (name + phone); no payment on the site. */
export default function CartView({ items, shops, t, locale, deals = [], suggest }: { items: Record<string, CartItem>; shops: Record<string, string>; t: StoreDict; locale: Locale; deals?: Deal[]; suggest?: ReactNode }) {
  const { bag, ready, removeFromBag, setSize, clearShop, toast } = useStore();
  const [form, setForm] = useState<Record<string, { name: string; phone: string; note: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});

  if (!ready) return <p className="wc-muted min-h-[70vh]" aria-busy="true">{t.common.loading}</p>;
  const lines = bag.filter((b) => items[b.item]);
  if (!lines.length)
    return (
      <div className="grid gap-10">
        <div className="wc-panel grid justify-items-start gap-3">
          <p>{t.cart.empty}</p>
          <Link href={`/${locale}/looks`} className="wc-btn sm">{t.cart.browse}</Link>
        </div>
        {suggest}
      </div>
    );

  const groups = new Map<string, typeof lines>();
  for (const l of lines) groups.set(items[l.item].shop, [...(groups.get(items[l.item].shop) ?? []), l]);

  async function send(shop: string, ls: typeof lines) {
    const f = form[shop] ?? { name: "", phone: "", note: "" };
    if (f.name.trim().length < 2 || f.phone.trim().length < 5) return setMsg((m) => ({ ...m, [shop]: t.cart.invalid }));
    setBusy(shop);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ shop, lines: ls.map((l) => ({ item: l.item, size: l.size, qty: l.qty, look: l.look })), name: f.name, phone: f.phone, note: f.note || undefined }),
      });
      if (r.status === 503) return setMsg((m) => ({ ...m, [shop]: t.cart.notLive }));
      if (!r.ok) return setMsg((m) => ({ ...m, [shop]: t.cart.fail }));
      clearShop(ls.map((l) => l.item));
      toast(t.cart.sent);
    } catch {
      setMsg((m) => ({ ...m, [shop]: t.cart.fail }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-8">
      <p className="wc-muted max-w-[60ch]">{t.cart.perShop}</p>
      {[...groups].map(([shop, ls]) => {
        const save = bagSaving(ls, deals, (id) => items[id]?.price);
        const off = Math.round(save.reduce((s, x) => s + x.save, 0) * 100) / 100;
        const sum = Math.round((ls.reduce((s, l) => s + items[l.item].price * l.qty, 0) - off) * 100) / 100;
        const f = form[shop] ?? { name: "", phone: "", note: "" };
        const set = (k: "name" | "phone" | "note", v: string) => setForm((x) => ({ ...x, [shop]: { ...f, [k]: v } }));
        return (
          <section key={shop} className="wc-panel grid gap-5 md:grid-cols-[1.3fr_1fr]">
            <div className="grid content-start gap-3">
              <h2 className="wc-h3">{shops[shop] ?? shop}</h2>
              <ul className="grid gap-3">
                {ls.map((l) => {
                  const it = items[l.item];
                  return (
                    <li key={`${l.item}-${l.size}`} className="wc-line">
                      <div className="th">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img width={600} height={600} src={it.img} {...itemSet(it.img)} sizes="120px" alt="" loading="lazy" />
                      </div>
                      <div className="grid gap-2">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium">{it.name}</span>
                          <span className="whitespace-nowrap">{it.price * l.qty} ₼</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <label className="flex items-center gap-2">
                            <span className="wc-muted">{t.look.size}</span>
                            <select className="wc-input !w-auto !py-1" value={l.size} onChange={(e) => setSize(l.item, l.size, e.target.value)}>
                              {it.sizes.map((s) => <option key={s}>{s}</option>)}
                            </select>
                          </label>
                          {l.qty > 1 && <span className="wc-muted">× {l.qty}</span>}
                          <button type="button" className="wc-link wc-hit ml-auto" onClick={() => removeFromBag(l.item, l.size)}>{t.cart.remove}</button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {off > 0 && (
                <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-3 text-sm">
                  <span className="wc-muted">{t.x.deal.set}</span>
                  <span>−{off} ₼</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-3">
                <span className="wc-muted">{t.look.total}</span>
                <span className="text-xl font-medium">{sum} ₼</span>
              </div>
            </div>
            <form className="grid content-start gap-3" onSubmit={(e) => { e.preventDefault(); send(shop, ls); }}>
              <label className="grid gap-1 text-sm">{t.cart.name}<input className="wc-input" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} required minLength={2} /></label>
              <label className="grid gap-1 text-sm">{t.cart.phone}<input className="wc-input" type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} required minLength={5} /></label>
              <label className="grid gap-1 text-sm">{t.cart.note}<textarea className="wc-input min-h-20" value={f.note} onChange={(e) => set("note", e.target.value)} maxLength={400} /></label>
              <button className="wc-btn" disabled={busy === shop}>{busy === shop ? t.common.loading : t.cart.send}</button>
              {msg[shop] && <p className="text-sm" role="alert">{msg[shop]}</p>}
            </form>
          </section>
        );
      })}
    </div>
  );
}
