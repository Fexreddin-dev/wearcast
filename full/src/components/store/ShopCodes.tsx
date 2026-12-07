"use client";

import { useCallback, useEffect, useState } from "react";
import type { ShowcaseDict } from "@/i18n/showcase";

interface Stats { views: number; saves: number; issued: number; redeemed: number; daily?: number[] }
interface Code { code: string; created: string; used?: string }
interface Contact { address: string; map: string; instagram: string; tiktok: string; whatsapp: string; buyUrl: string; discount: number }
type Field = Exclude<keyof Contact, "discount">;

/**
 * Showcase mode in the shop panel: the till checks a visitor's WearCast code (and marks it used), the shop sees
 * its last 30 days, and sets how visitors reach it (address, map, socials, its own payment page).
 */
export default function ShopCodes({ shop, sc, locale }: { shop: string; sc: ShowcaseDict; locale: string }) {
  const p = sc.panel;
  const [stats, setStats] = useState<Stats | null>(null);
  const [codes, setCodes] = useState<Code[]>([]);
  const [contact, setContact] = useState<Contact | null>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<"ok" | "used" | "bad" | "marked" | null>(null);
  const [saved, setSaved] = useState<"ok" | "url" | "err" | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/shop/codes?shop=${encodeURIComponent(shop)}`).catch(() => null);
    if (!r?.ok) return;
    const d = (await r.json()) as { codes: Code[]; stats: Stats; contact: Contact | null };
    setStats(d.stats);
    setCodes(d.codes);
    setContact((c) => c ?? d.contact);
  }, [shop]);
  useEffect(() => {
    setContact(null); // eslint-disable-line react-hooks/set-state-in-effect -- new shop, new form
    load();
  }, [load]);

  async function check(mark: boolean) {
    const code = q.trim().toUpperCase();
    if (code.length < 4) return;
    const r = await fetch("/api/shop/codes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shop, code, mark }) }).catch(() => null);
    if (!r?.ok) return setRes("bad");
    const { result } = (await r.json()) as { result: "ok" | "used" | "bad" };
    setRes(mark && result === "ok" ? "marked" : result);
    if (mark) load();
  }
  async function saveContact() {
    if (!contact) return;
    const r = await fetch("/api/shop/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shop, ...contact }) }).catch(() => null);
    if (r?.ok) setSaved("ok");
    else setSaved(r?.status === 400 ? "url" : "err");
    setTimeout(() => setSaved(null), 2600);
  }

  const num = (n: number) => n.toLocaleString(locale);
  const max = Math.max(1, ...(stats?.daily ?? [0]));
  const fields: { k: Field; label: string; hint?: string; url?: boolean }[] = [
    { k: "address", label: p.fAddress },
    { k: "map", label: p.fMap, url: true },
    { k: "instagram", label: p.fIg, hint: p.hintHandle },
    { k: "tiktok", label: p.fTt, hint: p.hintHandle },
    { k: "whatsapp", label: p.fWa, hint: "+994 50 000 00 00" },
    { k: "buyUrl", label: p.fBuy, hint: p.hintBuy, url: true },
  ];

  return (
    <div className="grid gap-8">
      <section className="wc-panel wc-till grid gap-4" aria-labelledby="till-h">
        <h2 id="till-h" className="wc-h3">{p.check}</h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); check(false); }}>
          <label className="grid gap-1 text-sm">
            {p.codes}
            <input className="wc-input wc-codein" value={q} maxLength={12} autoComplete="off" spellCheck={false} placeholder="WC-0000"
              onChange={(e) => { setQ(e.target.value.toUpperCase()); setRes(null); }} />
          </label>
          <button className="wc-btn">{p.checkBtn}</button>
          {res === "ok" && <button type="button" className="wc-btn ghost" onClick={() => check(true)}>{p.markUsed}</button>}
        </form>
        <p className={`wc-tillres ${res ?? ""}`} role="status" aria-live="polite">
          {res === "ok" ? p.ok : res === "used" ? p.used : res === "bad" ? p.bad : res === "marked" ? `${p.markUsed} ✓` : " "}
        </p>
      </section>

      <section className="grid gap-4" aria-labelledby="stats-h">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="stats-h" className="wc-h3">{p.stats}</h2>
          <span className="wc-muted text-sm">{p.last30}</span>
        </div>
        <ul className="wc-stats">
          {([["views", p.views], ["saves", p.saves], ["issued", p.issued], ["redeemed", p.redeemed]] as const).map(([k, label]) => (
            <li key={k}>
              <span className="n">{stats ? num(stats[k]) : "–"}</span>
              <span className="wc-muted text-sm">{label}</span>
            </li>
          ))}
        </ul>
        {stats?.daily && (
          <figure className="wc-spark">
            <figcaption className="wc-muted text-sm">{p.days14}</figcaption>
            <div className="bars" aria-hidden="true">
              {stats.daily.map((v, i) => <span key={i} style={{ transform: `scaleY(${Math.max(0.04, v / max)})` }} />)}
            </div>
            <span className="sr-only">{stats.daily.join(", ")}</span>
          </figure>
        )}
      </section>

      <section className="grid gap-4" aria-labelledby="codes-h">
        <h2 id="codes-h" className="wc-h3">{p.recent}</h2>
        {!codes.length ? <p className="wc-muted">{p.noCodes}</p> : (
          <ul className="wc-codelist">
            {codes.slice(0, 12).map((c) => (
              <li key={c.code}>
                <span className="code" translate="no">{c.code}</span>
                <span className="wc-muted text-sm">{new Date(c.created).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
                <span className={`wc-status ${c.used ? "on_sale" : "pending"}`}>{c.used ? p.isUsed : p.isFree}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="wc-panel grid gap-5" aria-labelledby="contact-h">
        <div className="grid gap-1">
          <h2 id="contact-h" className="wc-h3">{p.contact}</h2>
          {contact && <p className="wc-muted text-sm">{contact.discount > 0 ? `−${contact.discount}% · ` : ""}{p.discountNote}</p>}
        </div>
        {contact && (
          <form className="wc-contactform" onSubmit={(e) => { e.preventDefault(); saveContact(); }}>
            {fields.map((f) => (
              <label key={f.k} className="grid gap-1 text-sm">
                {f.label}
                <input className="wc-input" value={contact[f.k]} maxLength={200} inputMode={f.url ? "url" : f.k === "whatsapp" ? "tel" : undefined}
                  placeholder={f.url ? "https://" : f.hint} onChange={(e) => setContact({ ...contact, [f.k]: e.target.value })} />
                {f.url && f.hint && <span className="wc-muted text-xs">{f.hint}</span>}
              </label>
            ))}
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button className="wc-btn">{p.save}</button>
              <span className="text-sm" role="status">{saved === "ok" ? p.savedOk : saved === "url" ? p.urlBad : saved === "err" ? "×" : ""}</span>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
