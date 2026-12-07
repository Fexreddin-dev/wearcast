"use client";

import { useCallback, useEffect, useState } from "react";
import { fmt, type StoreDict } from "@/i18n/store";
import type { ShowcaseDict } from "@/i18n/showcase";
import { CART_ON } from "@/lib/store/mode";
import ShopCodes from "./ShopCodes";

type Side = "front" | "back" | "detail";
type Kind = "top" | "outer" | "bottom" | "dress" | "shoes";
interface Piece { key: string; files: Partial<Record<Side, File>>; prev: Partial<Record<Side, string>>; sizes: Record<string, number>; price: string; material: string; name: string; kind: Kind | ""; gender: "m" | "f" | "" }
interface Up {
  id: string; set: string; setName: string; name?: string; status: string; reason?: string; unsure?: string[]; info?: Record<string, unknown>; gender?: "m" | "f";
  photos: { front: string }; result?: { look?: string; cut?: string }; sizes: Record<string, number>; price: number; created: string;
}
interface Av { id: string; name: string; who: "f" | "m" | "k"; photo: string }
interface SSet { id: string; name: string; items: string[]; setPrice?: number; avatar?: string; status: string; result?: { look?: string } }
interface Me { status: "pending" | "active" | "paused"; credits: number; free: number; log: { n: number; time: string; note?: string }[]; avatars: Av[]; sets: SSet[] }

const SIZE_SET = ["XS", "S", "M", "L", "XL", "XXL"];
const DRAFT = "wc-upload-draft-2";
const blank = (): Piece => ({ key: Math.random().toString(36).slice(2, 8), files: {}, prev: {}, sizes: {}, price: "", material: "", name: "", kind: "", gender: "" });
const img = (id: string, f: string) => `/api/local-img?p=${encodeURIComponent(`${id}/${f}`)}`;

/**
 * Shop panel. Garments are uploaded one by one, each with its own price and stock; every garment that goes on sale
 * uses one credit (the admin adds credits). Sets are then built from garments on sale, with an optional lower set
 * price. The shop can add its own models (kids are saved only). The panel opens after the admin approves the shop.
 */
export default function ShopPanel({ t, sc, locale, shops, staff, initialShop }: { t: StoreDict; sc: ShowcaseDict; locale: string; shops: { id: string; name: string }[]; staff: boolean; initialShop: string | null }) {
  const x = t.x;
  const [shop, setShop] = useState(initialShop ?? shops[0]?.id ?? "");
  const [tab, setTab] = useState<"pieces" | "sets" | "avatars" | "codes">("pieces");
  const [by, setBy] = useState<"shop" | "team">(staff ? "team" : "shop");
  const [pieces, setPieces] = useState<Piece[]>([blank()]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [ups, setUps] = useState<Up[] | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) ?? "null") as Pick<Piece, "sizes" | "price" | "material" | "name" | "kind" | "gender">[] | null;
      if (d?.length) setPieces(d.map((p) => ({ ...blank(), ...p }))); // eslint-disable-line react-hooks/set-state-in-effect -- restore the saved draft once
    } catch { /* no draft */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(DRAFT, JSON.stringify(pieces.map(({ sizes, price, material, name, kind, gender }) => ({ sizes, price, material, name, kind, gender })))); } catch { /* private mode */ }
  }, [pieces]);

  const load = useCallback(async () => {
    if (!shop) return;
    try {
      const q = encodeURIComponent(shop);
      const [a, b] = await Promise.all([fetch(`/api/shop/uploads?shop=${q}`), fetch(`/api/shop/me?shop=${q}`)]);
      if (!a.ok || !b.ok) throw new Error();
      setUps(((await a.json()) as { uploads: Up[] }).uploads);
      setMe((await b.json()) as Me);
      setErr(false);
    } catch {
      setErr(true);
    }
  }, [shop]);
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- first load and on shop change
    const i = setInterval(load, 8000);
    return () => clearInterval(i);
  }, [load]);

  const upd = (k: string, f: (p: Piece) => Piece) => setPieces((ps) => ps.map((p) => (p.key === k ? f(p) : p)));
  function file(k: string, side: Side, f?: File) {
    if (!f) return;
    upd(k, (p) => ({ ...p, files: { ...p.files, [side]: f }, prev: { ...p.prev, [side]: URL.createObjectURL(f) } }));
  }
  const free = me?.free ?? 0;
  const ready = shop && pieces.length <= free && pieces.every((p) => p.files.front && Number(p.price) > 0 && Object.values(p.sizes).some((n) => n > 0));

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setMsg(t.panel.sending);
    const fd = new FormData();
    fd.set("meta", JSON.stringify({ shop, by, pieces: pieces.map((p) => ({ key: p.key, sizes: p.sizes, price: Number(p.price) || 0, material: p.material || undefined, name: p.name || undefined, kind: p.kind || undefined, gender: p.gender || undefined })) }));
    for (const p of pieces) for (const s of ["front", "back", "detail"] as Side[]) if (p.files[s]) fd.set(`${s}_${p.key}`, p.files[s]!);
    try {
      const r = await fetch("/api/shop/uploads", { method: "POST", body: fd });
      if (r.status === 503) return setMsg(t.panel.notLive);
      if (r.status === 402) return setMsg(x.shop.noCredits);
      if (!r.ok) return setMsg(t.common.error);
      setMsg(t.panel.sent);
      setPieces([blank()]);
      load();
    } catch {
      setMsg(t.common.error);
    } finally {
      setBusy(false);
    }
  }
  async function act(id: string, action: string, extra: Record<string, unknown> = {}) {
    const r = await fetch("/api/shop/uploads", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action, ...extra }) });
    if (!r.ok) setMsg(t.common.error);
    load();
  }

  const name = (u: Up) => u.name ?? (u.info?.name as string) ?? u.setName ?? u.id;
  const singles = (ups ?? []).filter((u) => u.set.startsWith("one-"));
  const older = (ups ?? []).filter((u) => !u.set.startsWith("one-"));

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          {shops.length > 1 || staff ? (
            <label className="grid gap-1 text-sm">
              {t.nav.shops}
              <select className="wc-input !w-auto" value={shop} onChange={(e) => setShop(e.target.value)}>
                {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          ) : null}
          {staff && (
            <div className="grid gap-1 text-sm" role="group" aria-label={t.panel.who}>
              <span>{t.panel.who}</span>
              <div className="flex gap-2">
                <button type="button" className="wc-chip" aria-pressed={by === "shop"} onClick={() => setBy("shop")}>{t.panel.byShop}</button>
                <button type="button" className="wc-chip" aria-pressed={by === "team"} onClick={() => setBy("team")}>{t.panel.byTeam}</button>
              </div>
            </div>
          )}
        </div>
        {me && (
          <div className="wc-credit" aria-live="polite">
            <span className="wc-muted text-sm">{x.shop.credits}</span>
            <strong>{fmt(x.shop.creditsLeft, { n: me.credits })}</strong>
          </div>
        )}
      </div>

      {err && <p className="text-sm" role="alert">{t.panel.notLive} <button type="button" className="wc-link" onClick={load}>{t.common.retry}</button></p>}
      {me && me.status !== "active" && <p className="wc-panel">{me.status === "paused" ? x.shop.paused : x.shop.pending}</p>}

      {me?.status === "active" && <>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t.panel.title}>
          {(["pieces", "sets", "avatars"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={`wc-chip ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>
              {x.shop[k]}{k === "pieces" && ups ? ` · ${singles.length}` : k === "sets" ? ` · ${me.sets.length}` : k === "avatars" ? ` · ${me.avatars.length}` : ""}
            </button>
          ))}
          {!CART_ON && (
            <button type="button" role="tab" aria-selected={tab === "codes"} className={`wc-chip ${tab === "codes" ? "on" : ""}`} onClick={() => setTab("codes")}>{sc.panel.tab}</button>
          )}
        </div>

        {tab === "pieces" && <>
          <section className="wc-panel grid gap-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="wc-h3">{x.shop.uploadOne}</h2>
              <details className="text-sm">
                <summary className="wc-link cursor-pointer">{t.panel.guide}</summary>
                <ul className="wc-muted mt-2 grid list-disc gap-1 pl-5">
                  <li>{t.panel.guide1}</li><li>{t.panel.guide2}</li><li>{t.panel.guide3}</li><li>{t.panel.guide4}</li>
                </ul>
              </details>
            </div>
            {free < 1 ? <p role="status">{x.shop.noCredits}</p> : (
              <>
                <ol className="grid gap-5">
                  {pieces.map((p, n) => (
                    <li key={p.key} className="grid gap-4 border-t border-[var(--line)] pt-5 first:border-0 first:pt-0 lg:grid-cols-[auto_1fr]">
                      <div className="flex gap-3">
                        {(["front", "back", "detail"] as Side[]).map((s) => (
                          <label key={s} className="wc-drop h-36 w-28">
                            {p.prev[s] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img width={600} height={600} src={p.prev[s]} alt="" />
                            ) : (
                              <span className="px-2 text-center text-xs">
                                {s === "front" ? t.panel.front : s === "back" ? t.panel.back : t.panel.detail}
                                <br />
                                <span className="wc-muted">{s === "front" ? t.panel.required : t.panel.recommended}</span>
                              </span>
                            )}
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => file(p.key, s, e.target.files?.[0])} aria-label={`${n + 1}: ${s}`} />
                          </label>
                        ))}
                      </div>
                      <div className="grid content-start gap-3">
                        <div className="flex flex-wrap gap-3">
                          <label className="grid gap-1 text-sm">{t.admin.name} <input className="wc-input !w-56" value={p.name} maxLength={80} onChange={(e) => upd(p.key, (q) => ({ ...q, name: e.target.value }))} /></label>
                          <label className="grid gap-1 text-sm">{t.wardrobe.kindQ}
                            <select className="wc-input !w-auto" value={p.kind} onChange={(e) => upd(p.key, (q) => ({ ...q, kind: e.target.value as Kind }))}>
                              <option value="" />
                              {(["top", "outer", "bottom", "dress", "shoes"] as const).map((k) => <option key={k} value={k}>{t.kind[k]}</option>)}
                            </select>
                          </label>
                          <div className="grid gap-1 text-sm" role="group" aria-label={x.who.label}>
                            <span>{x.who.label}</span>
                            <div className="flex gap-2">
                              {(["f", "m"] as const).map((g) => <button key={g} type="button" className="wc-chip" aria-pressed={p.gender === g} onClick={() => upd(p.key, (q) => ({ ...q, gender: g }))}>{x.who[g]}</button>)}
                            </div>
                          </div>
                        </div>
                        <div className="grid gap-1 text-sm">
                          <span>{t.panel.sizes}</span>
                          <div className="flex flex-wrap gap-2">
                            {SIZE_SET.map((s) => (
                              <label key={s} className="grid w-14 gap-1 text-center text-xs">
                                <span>{s}</span>
                                <input className="wc-input !px-1 text-center" type="number" min={0} max={9999} inputMode="numeric" value={p.sizes[s] ?? ""} onChange={(e) => upd(p.key, (q) => ({ ...q, sizes: { ...q.sizes, [s]: Math.max(0, Number(e.target.value) || 0) } }))} />
                              </label>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <label className="grid gap-1 text-sm">{t.panel.price} <input className="wc-input !w-32" type="number" min={0} inputMode="decimal" required value={p.price} onChange={(e) => upd(p.key, (q) => ({ ...q, price: e.target.value }))} /></label>
                          <label className="grid gap-1 text-sm">{t.panel.material} <span className="sr-only">({t.panel.optional})</span><input className="wc-input !w-48" value={p.material} maxLength={60} onChange={(e) => upd(p.key, (q) => ({ ...q, material: e.target.value }))} /></label>
                          {pieces.length > 1 && <button type="button" className="wc-link wc-hit self-end text-sm" aria-label="×" onClick={() => setPieces((ps) => ps.filter((q) => q.key !== p.key))}>×</button>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="flex flex-wrap items-center gap-3">
                  {pieces.length < Math.min(8, free) && <button type="button" className="wc-btn ghost sm" onClick={() => setPieces((ps) => [...ps, blank()])}>+ {t.panel.addItem}</button>}
                  <button type="button" className="wc-btn" onClick={submit} disabled={!ready || busy}>{busy ? t.panel.sending : t.panel.submit}</button>
                  {msg && <span className="text-sm" role="status">{msg}</span>}
                </div>
              </>
            )}
          </section>

          <section className="grid gap-4">
            <h2 className="wc-h3">{t.panel.list}</h2>
            {!ups && !err && <p className="wc-muted">{t.common.loading}</p>}
            {ups && !ups.length && <p className="wc-muted">{t.admin.none}</p>}
            {ups && ups.length > 0 && (
              <ul className="grid gap-3">
                {[...singles, ...older].map((u) => (
                  <li key={u.id} className="wc-line">
                    <div className="th">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img width={600} height={600} src={img(u.id, u.result?.look ?? u.result?.cut ?? u.photos.front)} alt="" loading="lazy" />
                    </div>
                    <div className="grid gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{name(u)} <span className="wc-muted text-sm">· {u.price} ₼</span></span>
                        <span className={`wc-status ${u.status}`}>{t.panel.st[u.status as keyof typeof t.panel.st] ?? u.status}</span>
                      </div>
                      {u.reason && <p className="wc-muted text-sm">{t.panel.reason}: {u.reason}</p>}
                      {u.unsure && u.unsure.length > 0 && <Ask fields={u.unsure} t={t} onSave={(answers) => act(u.id, "answer", { answers })} />}
                      {u.status === "shop_review" && (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="wc-btn sm" onClick={() => act(u.id, "shop_approve")}>{t.panel.approve}</button>
                          <button type="button" className="wc-btn ghost sm" onClick={() => { const note = prompt(t.panel.reason); if (note) act(u.id, "need_photo", { note }); }}>{t.panel.needPhoto}</button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>}

        {tab === "sets" && <Sets t={t} shop={shop} me={me} pieces={singles.filter((u) => u.status === "on_sale")} name={name} reload={load} />}
        {tab === "avatars" && <Avatars t={t} shop={shop} me={me} reload={load} />}
        {tab === "codes" && <ShopCodes shop={shop} sc={sc} locale={locale} />}
      </>}
    </div>
  );
}

function Sets({ t, shop, me, pieces, name, reload }: { t: StoreDict; shop: string; me: Me; pieces: Up[]; name: (u: Up) => string; reload: () => void }) {
  const x = t.x;
  const [pick, setPick] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [avatar, setAvatar] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const chosen = pieces.filter((u) => pick.includes(u.id));
  const g = chosen.find((u) => u.gender)?.gender;
  const sum = Math.round(chosen.reduce((s, u) => s + u.price, 0) * 100) / 100;
  const sp = Number(price) || 0;
  const off = sp > 0 && sp < sum ? Math.round((1 - sp / sum) * 100) : 0;
  const ok = chosen.length >= 2 && (!price || (sp > 0 && sp < sum));
  const byId = new Map(pieces.map((u) => [u.id, u]));

  async function create() {
    if (!ok) return;
    const r = await fetch("/api/shop/sets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shop, name: title, items: pick, ...(sp ? { setPrice: sp } : {}), ...(avatar ? { avatar } : {}) }) });
    if (!r.ok) return setMsg(t.common.error);
    setPick([]); setTitle(""); setPrice(""); setMsg(null);
    reload();
  }

  return (
    <div className="grid gap-8">
      <section className="wc-panel grid gap-5">
        <h2 className="wc-h3">{x.shop.newSet}</h2>
        {!pieces.length ? <p className="wc-muted">{x.shop.noPieces}</p> : <>
          <div className="grid gap-2" role="group" aria-label={x.shop.pickPieces}>
            <span className="text-sm">{x.shop.pickPieces}</span>
            <ul className="wc-pick-grid">
              {pieces.map((u) => {
                const on = pick.includes(u.id);
                const other = !!g && !!u.gender && u.gender !== g && !on; // men's and women's never in one set
                return (
                  <li key={u.id}>
                    <button type="button" className="wc-pick" aria-pressed={on} disabled={other} onClick={() => setPick((p) => (on ? p.filter((i) => i !== u.id) : [...p, u.id].slice(0, 6)))}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img width={300} height={300} src={img(u.id, u.result?.cut ?? u.photos.front)} alt="" loading="lazy" />
                      <span className="text-xs">{name(u)}</span>
                      <span className="wc-muted text-xs">{u.price} ₼</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">{t.panel.setName}<input className="wc-input !w-56" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} /></label>
            <span className="grid gap-1 text-sm"><span className="wc-muted">{x.shop.sum}</span><strong>{sum} ₼</strong></span>
            <label className="grid gap-1 text-sm">{x.shop.setPrice} <span className="sr-only">({t.panel.optional})</span>
              <input className="wc-input !w-32" type="number" min={0} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-invalid={!!price && !(sp > 0 && sp < sum)} />
            </label>
            {off > 0 && <span className="wc-deal"><s>{sum} ₼</s>{sp} ₼<span className="off">{fmt(x.deal.off, { n: off })}</span></span>}
            {me.avatars.some((a) => a.who !== "k") && (
              <label className="grid gap-1 text-sm">{x.avatar.pick}
                <select className="wc-input !w-auto" value={avatar} onChange={(e) => setAvatar(e.target.value)}>
                  <option value="">—</option>
                  {me.avatars.filter((a) => a.who !== "k" && (!g || a.who === g)).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            )}
            <button type="button" className="wc-btn" disabled={!ok} onClick={create}>{x.shop.create}</button>
            {msg && <span className="text-sm" role="status">{msg}</span>}
          </div>
        </>}
      </section>

      <section className="grid gap-4">
        <h2 className="wc-h3">{x.shop.sets}</h2>
        {!me.sets.length ? <p className="wc-muted">{t.admin.none}</p> : (
          <ul className="grid gap-3">
            {me.sets.map((s) => {
              const sm = s.items.reduce((a, id) => a + (byId.get(id)?.price ?? 0), 0);
              return (
                <li key={s.id} className="wc-line">
                  <div className="th wc-mini-board">
                    {s.items.slice(0, 4).map((id) => {
                      const u = byId.get(id);
                      // eslint-disable-next-line @next/next/no-img-element
                      return u ? <img key={id} width={200} height={200} src={img(u.id, u.result?.cut ?? u.photos.front)} alt="" loading="lazy" /> : null;
                    })}
                  </div>
                  <div className="grid gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{s.name || `${s.items.length} ${t.look.items}`}</span>
                      <span className={`wc-status ${s.status}`}>{x.shop.setStatus[s.status as keyof typeof x.shop.setStatus] ?? s.status}</span>
                    </div>
                    <span className="text-sm">{s.setPrice ? <span className="wc-deal"><s>{sm} ₼</s>{s.setPrice} ₼</span> : `${sm} ₼`}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Avatars({ t, shop, me, reload }: { t: StoreDict; shop: string; me: Me; reload: () => void }) {
  const x = t.x;
  const [who, setWho] = useState<"f" | "m" | "k">("f");
  const [nm, setNm] = useState("");
  const [f, setF] = useState<File | null>(null);
  const [prev, setPrev] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  async function add() {
    if (!f) return;
    const fd = new FormData();
    fd.set("shop", shop); fd.set("name", nm); fd.set("who", who); fd.set("photo", f);
    const r = await fetch("/api/shop/avatars", { method: "POST", body: fd });
    if (!r.ok) return setMsg(t.common.error);
    setF(null); setPrev(null); setNm(""); setMsg(null);
    reload();
  }
  return (
    <div className="grid gap-8">
      <section className="wc-panel grid gap-5">
        <h2 className="wc-h3">{x.shop.addAvatar}</h2>
        <div className="flex flex-wrap items-end gap-4">
          <label className="wc-drop h-48 w-32">
            {prev ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img width={300} height={450} src={prev} alt="" />
            ) : <span className="px-2 text-center text-xs">{x.avatar.photo}<br /><span className="wc-muted">{t.panel.required}</span></span>}
            <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={x.avatar.photo} onChange={(e) => { const g = e.target.files?.[0]; if (g) { setF(g); setPrev(URL.createObjectURL(g)); } }} />
          </label>
          <div className="grid gap-3">
            <label className="grid gap-1 text-sm">{x.avatar.name}<input className="wc-input !w-48" value={nm} maxLength={40} onChange={(e) => setNm(e.target.value)} /></label>
            <div className="flex gap-2" role="group" aria-label={x.who.label}>
              {(["f", "m", "k"] as const).map((g) => <button key={g} type="button" className="wc-chip" aria-pressed={who === g} onClick={() => setWho(g)}>{x.who[g]}</button>)}
            </div>
            {who === "k" && <p className="wc-muted text-sm">{x.shop.kidNote}</p>}
            <p className="wc-muted text-xs">{x.avatar.photoNote}</p>
            <button type="button" className="wc-btn w-fit" disabled={!f} onClick={add}>{x.avatar.save}</button>
            {msg && <span className="text-sm" role="status">{msg}</span>}
          </div>
        </div>
      </section>
      {me.avatars.length > 0 && (
        <ul className="wc-grid four">
          {me.avatars.map((a) => (
            <li key={a.id} className="wc-av">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img width={300} height={450} src={`/api/local-img?av=${encodeURIComponent(shop)}&f=${encodeURIComponent(a.photo)}`} alt={a.name} loading="lazy" />
              <span className="text-sm">{a.name} <span className="wc-muted">· {x.who[a.who]}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Ask({ fields, t, onSave }: { fields: string[]; t: StoreDict; onSave: (a: Record<string, string>) => void }) {
  const [a, setA] = useState<Record<string, string>>({});
  return (
    <form className="flex flex-wrap items-end gap-2 text-sm" onSubmit={(e) => { e.preventDefault(); onSave(a); }}>
      <span className="wc-muted w-full">{t.panel.askUnsure}</span>
      {fields.map((f) => (
        <label key={f} className="grid gap-1">
          {f === "kind" ? t.wardrobe.kindQ : f === "gender" ? t.filters.who : f}
          {f === "kind" ? (
            <select className="wc-input !w-auto" value={a[f] ?? ""} onChange={(e) => setA({ ...a, [f]: e.target.value })}>
              <option value="" />
              {(["top", "outer", "bottom", "dress", "shoes"] as const).map((k) => <option key={k} value={k}>{t.kind[k]}</option>)}
            </select>
          ) : f === "gender" ? (
            <select className="wc-input !w-auto" value={a[f] ?? ""} onChange={(e) => setA({ ...a, [f]: e.target.value })}>
              <option value="" /><option value="f">{t.filters.women}</option><option value="m">{t.filters.men}</option>
            </select>
          ) : (
            <input className="wc-input !w-40" value={a[f] ?? ""} onChange={(e) => setA({ ...a, [f]: e.target.value })} />
          )}
        </label>
      ))}
      <button className="wc-btn sm">{t.wardrobe.save}</button>
    </form>
  );
}
