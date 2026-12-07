"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import CountUp from "./CountUp";

interface AShop { id: string; name: string; city: string; status: "pending" | "active" | "paused"; discount?: number; demo?: boolean; credits: number; creditLog?: { n: number; time: string; by: string; note?: string }[]; avatars?: { id: string }[] }
interface AUp { id: string; shop: string; set: string; setName: string; name?: string; price: number; status: string; info?: Record<string, unknown>; photos: { front: string }; result?: { look?: string; cut?: string; checks?: Record<string, unknown> }; created: string }
interface AOrder { id: string; shop: string; lines: { name: string; size: string; price: number; qty: number }[]; contact: { name: string; phone: string; note?: string }; status: string; created: string; discount?: number }
interface ASet { id: string; shop: string; name: string; items: string[]; setPrice?: number; status: string; result?: { look?: string } }

const img = (id: string, f: string) => `/api/local-img?p=${encodeURIComponent(`${id}/${f}`)}`;
const STATUSES = ["checking", "making", "lab", "shop_review", "on_sale", "need_photo", "rejected"] as const;

/** Admin: every report on one page. Overview, shops (approve, pause, credits, discount), the garment queue, sets,
 *  orders with set discounts, pictures made and their cost. */
export default function AdminView({ t, locale }: { t: StoreDict; locale: Locale }) {
  const a = t.x.admin;
  const [d, setD] = useState<{ shops: AShop[]; uploads: AUp[]; orders: AOrder[]; sets: ASet[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", city: "Bakı" });
  const [filter, setFilter] = useState<string>("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin");
      if (r.status === 503) return setErr(t.panel.notLive);
      if (!r.ok) return setErr(t.common.error);
      setD(await r.json());
      setErr(null);
    } catch {
      setErr(t.common.error);
    }
  }, [t]);
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- first load
    const i = setInterval(load, 10000);
    return () => clearInterval(i);
  }, [load]);

  const post = async (b: unknown) => { await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); load(); };
  const act = async (id: string, action: string, note?: string) => { await fetch("/api/shop/uploads", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action, note }) }); load(); };

  if (err) return <p role="alert">{err} <button type="button" className="wc-link" onClick={load}>{t.common.retry}</button></p>;
  if (!d) return <p className="wc-muted">{t.common.loading}</p>;
  const shopName = new Map(d.shops.map((s) => [s.id, s.name]));
  const upById = new Map(d.uploads.map((u) => [u.id, u]));
  const count = (st: string) => d.uploads.filter((u) => u.status === st).length;
  const queue = d.uploads.filter((u) => !["on_sale", "rejected"].includes(u.status) && (!filter || u.status === filter));
  const pendingShops = d.shops.filter((s) => s.status === "pending");
  const made = d.uploads.filter((u) => u.result?.look).length + d.sets.filter((s) => s.result?.look).length;
  const orderSum = (o: AOrder) => Math.round((o.lines.reduce((s, l) => s + l.price * l.qty, 0) - (o.discount ?? 0)) * 100) / 100;
  const log = d.shops.flatMap((s) => (s.creditLog ?? []).map((l) => ({ ...l, shop: s.name }))).sort((x, y) => y.time.localeCompare(x.time)).slice(0, 30);
  const nm = (u: AUp) => u.name ?? (u.info?.name as string) ?? u.setName ?? u.id;

  return (
    <div className="grid gap-12">
      <section className="grid gap-4" aria-labelledby="a-over">
        <h2 id="a-over" className="wc-h3">{a.overview}</h2>
        <dl className="wc-kpis">
          <div><dt>{t.admin.shops}</dt><dd><CountUp n={d.shops.filter((s) => s.status === "active").length} /><small> / {d.shops.length}</small></dd></div>
          <div><dt>{a.pending}</dt><dd><CountUp n={pendingShops.length} /></dd></div>
          <div><dt>{a.byStatus}</dt><dd><CountUp n={count("on_sale")} /><small> / {d.uploads.length}</small></dd></div>
          <div><dt>{a.sets}</dt><dd><CountUp n={d.sets.filter((s) => s.status === "on_sale").length} /><small> / {d.sets.length}</small></dd></div>
          <div><dt>{a.orders}</dt><dd><CountUp n={d.orders.length} /><small> · {Math.round(d.orders.reduce((s, o) => s + orderSum(o), 0))} ₼</small></dd></div>
          <div><dt>{a.gens}</dt><dd><CountUp n={made} /><small> · {a.localCost}</small></dd></div>
          <div><dt>{a.users}</dt><dd><small>{a.usersLocal}</small></dd></div>
        </dl>
      </section>

      {pendingShops.length > 0 && (
        <section className="wc-panel grid gap-3">
          <h2 className="wc-h3">{a.pending} · {pendingShops.length}</h2>
          <ul className="grid gap-2">
            {pendingShops.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3">
                <span>{s.name} <span className="wc-muted">· {s.city}</span></span>
                <button type="button" className="wc-btn sm" onClick={() => post({ action: "shop_set", id: s.id, status: "active" })}>{a.approve}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-4">
        <h2 className="wc-h3">{t.admin.shops}</h2>
        <div className="overflow-x-auto">
          <table className="wc-table">
            <thead><tr><th>{t.admin.name}</th><th>{a.status}</th><th>{a.byStatus}</th><th>{a.credits}</th><th>{t.admin.discount}</th><th>{a.avatars}</th><th /></tr></thead>
            <tbody>
              {d.shops.map((s) => (
                <tr key={s.id}>
                  <td>{s.name} <span className="wc-muted text-xs">· {s.city}{s.demo ? ` · ${t.look.demo}` : ""}</span></td>
                  <td><span className={`wc-status ${s.status}`}>{s.status === "pending" ? a.pending : s.status === "paused" ? t.admin.pause : "✓"}</span></td>
                  <td>{d.uploads.filter((u) => u.shop === s.id && u.status === "on_sale").length} / {d.uploads.filter((u) => u.shop === s.id).length}</td>
                  <td>
                    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(new FormData(e.currentTarget).get("n")); if (n) post({ action: "credits", id: s.id, n }); e.currentTarget.reset(); }}>
                      <strong>{s.credits}</strong>
                      <input name="n" className="wc-input !w-20 !py-1" type="number" min={-500} max={500} placeholder="+10" aria-label={`${a.add}: ${s.name}`} />
                      <button className="wc-btn ghost sm">{a.add}</button>
                    </form>
                  </td>
                  <td>
                    <input className="wc-input !w-20 !py-1" type="number" min={0} max={70} defaultValue={s.discount ?? 0} aria-label={`${t.admin.discount}: ${s.name}`}
                      onBlur={(e) => post({ action: "shop_set", id: s.id, discount: Math.min(70, Math.max(0, Number(e.target.value) || 0)) })} />
                  </td>
                  <td>{s.avatars?.length ?? 0}</td>
                  <td className="whitespace-nowrap">
                    {s.status === "pending" ? (
                      <button type="button" className="wc-btn sm" onClick={() => post({ action: "shop_set", id: s.id, status: "active" })}>{a.approve}</button>
                    ) : (
                      <button type="button" className="wc-btn ghost sm" onClick={() => post({ action: "shop_set", id: s.id, status: s.status === "paused" ? "active" : "paused" })}>
                        {s.status === "paused" ? t.admin.resume : t.admin.pause}
                      </button>
                    )}{" "}
                    <Link href={`/${locale}/shop-panel?shop=${s.id}`} className="wc-link text-sm">{t.forShops.panel}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (form.name.trim().length > 1) { post({ action: "shop_new", ...form }); setForm({ name: "", city: form.city }); } }}>
          <label className="grid gap-1 text-sm">{t.admin.name}<input className="wc-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /></label>
          <label className="grid gap-1 text-sm">{t.admin.city}<input className="wc-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required minLength={2} /></label>
          <button className="wc-btn sm">{t.admin.newShop}</button>
        </form>
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="wc-h3">{t.admin.queue} · {queue.length}</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label={a.status}>
            <button type="button" className="wc-chip" aria-pressed={!filter} onClick={() => setFilter("")}>{a.all}</button>
            {STATUSES.filter((st) => st !== "on_sale" && st !== "rejected").map((st) => (
              <button key={st} type="button" className="wc-chip" aria-pressed={filter === st} onClick={() => setFilter(st)}>{t.panel.st[st]} · {count(st)}</button>
            ))}
          </div>
        </div>
        <p className="wc-muted text-sm">{STATUSES.map((st) => `${t.panel.st[st]}: ${count(st)}`).join(" · ")}</p>
        {!queue.length ? <p className="wc-muted">{t.admin.none}</p> : (
          <ul className="grid gap-3">
            {queue.map((u) => (
              <li key={u.id} className="wc-line">
                <div className="th">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img width={600} height={600} src={img(u.id, u.result?.look ?? u.result?.cut ?? u.photos.front)} alt="" loading="lazy" />
                </div>
                <div className="grid gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{nm(u)} · <span className="wc-muted">{shopName.get(u.shop) ?? u.shop} · {u.price} ₼</span></span>
                    <span className={`wc-status ${u.status}`}>{t.panel.st[u.status as keyof typeof t.panel.st] ?? u.status}</span>
                  </div>
                  {u.result?.checks && <p className="wc-muted text-xs">{Object.entries(u.result.checks).map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}</p>}
                  <div className="flex flex-wrap gap-2">
                    {u.status === "lab" && (u.result?.look || (u.set.startsWith("one-") && u.result?.cut)) && <button type="button" className="wc-btn sm" onClick={() => act(u.id, "approve_lab")}>{t.admin.approve}</button>}
                    {u.status === "lab" && <a className="wc-link text-sm" href="http://127.0.0.1:8765/#site" target="_blank" rel="noreferrer">{t.admin.lab}</a>}
                    <button type="button" className="wc-btn ghost sm" onClick={() => { const n = prompt(t.admin.reason); if (n) act(u.id, "reject", n); }}>{t.admin.reject}</button>
                    <button type="button" className="wc-btn ghost sm" onClick={() => { const n = prompt(t.admin.reason); if (n) act(u.id, "need_photo", n); }}>{t.panel.needPhoto}</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="wc-h3">{a.sets} · {d.sets.length}</h2>
        {!d.sets.length ? <p className="wc-muted">{t.admin.none}</p> : (
          <div className="overflow-x-auto">
            <table className="wc-table">
              <thead><tr><th>{a.shop}</th><th>{t.admin.name}</th><th>{t.x.shop.pieces}</th><th>{a.sum}</th><th>{a.status}</th><th /></tr></thead>
              <tbody>
                {d.sets.map((s) => {
                  const sum = s.items.reduce((x, id) => x + (upById.get(id)?.price ?? 0), 0);
                  return (
                    <tr key={s.id}>
                      <td>{shopName.get(s.shop) ?? s.shop}</td>
                      <td>{s.name || "—"}</td>
                      <td className="text-sm">{s.items.map((id) => (upById.get(id) ? nm(upById.get(id)!) : id)).join(", ")}</td>
                      <td>{s.setPrice ? <span className="wc-deal"><s>{sum} ₼</s>{s.setPrice} ₼</span> : `${sum} ₼`}</td>
                      <td><span className={`wc-status ${s.status}`}>{t.x.shop.setStatus[s.status as keyof typeof t.x.shop.setStatus] ?? s.status}</span></td>
                      <td className="whitespace-nowrap">
                        {s.status === "lab" && s.result?.look && <button type="button" className="wc-btn sm" onClick={() => post({ action: "set", id: s.id, status: "on_sale" })}>{t.admin.approve}</button>}{" "}
                        {s.status !== "rejected" && <button type="button" className="wc-btn ghost sm" onClick={() => { const n = prompt(t.admin.reason); if (n) post({ action: "set", id: s.id, status: "rejected", note: n }); }}>{t.admin.reject}</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="wc-h3">{t.admin.orders} · {d.orders.length}</h2>
        {!d.orders.length ? <p className="wc-muted">{t.admin.none}</p> : (
          <div className="overflow-x-auto">
            <table className="wc-table">
              <tbody>
                {d.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="whitespace-nowrap text-xs">{o.created.slice(0, 16).replace("T", " ")}</td>
                    <td>{shopName.get(o.shop) ?? o.shop}</td>
                    <td className="text-sm">{o.lines.map((l) => `${l.name} (${l.size})${l.qty > 1 ? ` ×${l.qty}` : ""}`).join(", ")}</td>
                    <td className="whitespace-nowrap">{orderSum(o)} ₼{o.discount ? <span className="wc-muted text-xs"> (−{o.discount} ₼)</span> : null}</td>
                    <td className="text-sm">{o.contact.name}<br />{o.contact.phone}</td>
                    <td>
                      <select className="wc-input !w-auto !py-1" value={o.status} onChange={(e) => post({ action: "order", id: o.id, status: e.target.value })} aria-label={o.id}>
                        <option value="new">new</option><option value="seen">seen</option><option value="done">done</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="wc-h3">{a.log}</h2>
        {!log.length ? <p className="wc-muted">{t.admin.none}</p> : (
          <div className="overflow-x-auto">
            <table className="wc-table">
              <tbody>
                {log.map((l, k) => (
                  <tr key={k}>
                    <td className="whitespace-nowrap text-xs">{l.time.slice(0, 16).replace("T", " ")}</td>
                    <td>{l.shop}</td>
                    <td>{l.n > 0 ? `+${l.n}` : l.n}</td>
                    <td className="wc-muted text-sm">{l.by}{l.note ? ` · ${l.note}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="wc-panel grid gap-2">
        <p className="wc-muted text-sm">{t.admin.local}</p>
        <Link href={`/${locale}/admin/legacy`} className="wc-link w-fit text-sm">{t.admin.legacy} →</Link>
      </section>
    </div>
  );
}
