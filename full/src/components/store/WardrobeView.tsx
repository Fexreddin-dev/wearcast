"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { fmt, type StoreDict } from "@/i18n/store";
import { combos, warmthFor, type SItem } from "@/lib/store/stylist";
import { sceneSet, itemSet } from "@/lib/store/img";
import { useStore, type OwnItem, type OwnLook } from "./state";

const KINDS: OwnItem["kind"][] = ["top", "outer", "bottom", "dress", "shoes"];

/** Reads a photo on this device and shrinks it (it never leaves the device). */
async function shrink(file: File, max = 520): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A look shown by its garments only, laid out like a set photo: the top or coat upper left, the bottom on the
 *  right, shoes lower left, a dress in the middle. If the look has a real set photo, that photo is used. */
export function SetBoard({ items, scene, eager }: { items: { id: string; img: string; kind: OwnItem["kind"] }[]; scene?: string | null; eager?: boolean }) {
  if (scene)
    // eslint-disable-next-line @next/next/no-img-element
    return <img width={960} height={1200} src={scene} {...sceneSet(scene)} sizes="(max-width: 767px) 31vw, 25vw" alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} className="wc-board-photo" />;
  const outer = items.find((i) => i.kind === "outer");
  const top = items.find((i) => i.kind === "top");
  const bottom = items.find((i) => i.kind === "bottom");
  const dress = items.find((i) => i.kind === "dress");
  const shoes = items.find((i) => i.kind === "shoes");
  const slots: [typeof items[number] | undefined, string][] = dress
    ? [[dress, "dress"], [outer, "side"], [shoes, "shoes"]]
    : [[outer ?? top, "up"], [outer && top ? top : undefined, "inner"], [bottom, "down"], [shoes, "shoes"]];
  return (
    <div className="wc-board" aria-hidden="true">
      {slots.filter(([i]) => i).map(([i, slot]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i!.id + slot} width={600} height={600} src={i!.img} alt="" loading="lazy" className={`b-${slot}`} />
      ))}
    </div>
  );
}

export default function WardrobeView({ t, locale }: { t: StoreDict; locale: Locale }) {
  const { items, looks, addItem, removeItem, removeLook, toast } = useStore();
  const [kind, setKind] = useState<OwnItem["kind"] | "">("");
  const [wx, setWx] = useState<{ temp?: number; busy?: boolean; fail?: boolean }>({});
  const [draft, setDraft] = useState<{ img?: string; name: string; kind: OwnItem["kind"]; warmth: number; gender: "m" | "f" | "u" }>({ name: "", kind: "top", warmth: 3, gender: "f" });
  const x = t.x;
  const fileRef = useRef<HTMLInputElement>(null);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  async function weather() {
    setWx({ busy: true });
    try {
      const r = await fetch("/api/store/weather?city=Baku");
      if (!r.ok) throw new Error();
      setWx({ temp: ((await r.json()) as { temp: number }).temp });
    } catch {
      setWx({ fail: true });
    }
  }
  const lookWarmth = (l: OwnLook) => l.warmth ?? (l.items.length ? l.items.map((id) => byId.get(id)?.warmth ?? 3).reduce((a, b) => a + b, 0) / l.items.length : 3);
  const want = wx.temp !== undefined ? warmthFor(wx.temp) : null;
  const ranked = want === null ? looks : [...looks].sort((a, b) => Math.abs(lookWarmth(a) - want) - Math.abs(lookWarmth(b) - want));

  async function onFile(f?: File) {
    if (!f) return;
    try {
      const img = await shrink(f);
      setDraft((d) => ({ ...d, img, name: d.name || f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 40) }));
    } catch {
      toast(t.common.error);
    }
  }
  function save() {
    if (!draft.img || !draft.name.trim()) return;
    const before = combos(items as SItem[], 50).length;
    const it: OwnItem = { id: `own-${Date.now().toString(36)}`, name: draft.name.trim(), kind: draft.kind, img: draft.img, warmth: draft.kind === "outer" ? 4 : draft.warmth, gender: draft.gender };
    addItem(it);
    const after = combos([it, ...items] as SItem[], 50).length;
    setDraft({ name: "", kind: draft.kind, warmth: 3, gender: draft.gender });
    if (fileRef.current) fileRef.current.value = "";
    toast(after > before ? `${t.wardrobe.saved} · +${after - before} ${t.wardrobe.looks.toLowerCase()}` : t.wardrobe.saved);
  }

  const shownItems = items.filter((i) => !kind || i.kind === kind);

  return (
    <div className="grid gap-12">
      <section className="grid gap-5">
        {/* weather advice: optional and quiet, a small link beside the heading, no explaining panel */}
        <div className="wc-sec-h !mb-0 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="wc-h3">{t.wardrobe.looks}</h2>
          {want === null ? (
            <button type="button" className="wc-link wc-hit text-sm" onClick={weather} disabled={wx.busy}>{wx.busy ? t.common.loading : wx.fail ? t.filters.weatherFail : t.filters.weather}</button>
          ) : (
            <span className="wc-muted text-sm">{fmt(t.wardrobe.today, { t: wx.temp! })}</span>
          )}
        </div>
        {ranked.length ? (
          <div className="wc-grid four">
            {ranked.map((l, k) => {
              const w = lookWarmth(l);
              const note = want === null ? null : k === 0 && Math.abs(w - want) <= 1 ? t.wardrobe.best : w - want > 1 ? t.wardrobe.tooWarm : want - w > 1 ? t.wardrobe.tooLight : null;
              const its = l.items.map((id) => byId.get(id)).filter((i): i is OwnItem => !!i);
              return (
                <div key={l.id} className="wc-card wc-set wc-xcard">
                  <div className="pic board">
                    <SetBoard items={its} scene={l.scene} eager={k < 2} />
                    {l.demo && <span className="wc-demo" title={t.wardrobe.demoNote}>{t.look.demo}</span>}
                    {note && <span className="wc-demo note !left-auto right-2.5">{note}</span>}
                  </div>
                  <div className="row">
                    <Link href={`/${locale}/avatar?items=${encodeURIComponent(l.items.join("+"))}${l.img ? `&look=${encodeURIComponent(l.id)}` : ""}`} className="wc-link wc-hit text-sm">{x.wardrobe.tryOn}</Link>
                    <button type="button" className="wc-x" onClick={() => removeLook(l.id)} aria-label={t.wardrobe.remove} title={t.wardrobe.remove}>×</button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="wc-muted">{t.wardrobe.emptyLooks}</p>
        )}
      </section>

      <section className="grid gap-5">
        <div className="wc-sec-h !mb-0"><h2 className="wc-h3">{t.wardrobe.items}</h2></div>
        <div className="wc-rail" role="group" aria-label={t.wardrobe.kindQ}>
          <button type="button" className="wc-chip" aria-pressed={!kind} onClick={() => setKind("")}>{t.filters.any}</button>
          {KINDS.map((k) => <button key={k} type="button" className="wc-chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? "" : k)}>{t.kind[k]}</button>)}
        </div>
        {shownItems.length ? (
          <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {shownItems.map((i) => (
              <li key={i.id} className="wc-card wc-xcard">
                <div className="wc-tile !aspect-square bg-[var(--card)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img width={600} height={600} src={i.img} {...itemSet(i.img)} sizes="(max-width: 640px) 31vw, 200px" alt="" loading="lazy" className="!object-contain p-2 sm:p-3" />
                  {i.demo && <span className="wc-demo">{t.look.demo}</span>}
                </div>
                <span className="s line-clamp-1">{i.name}</span>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <Link href={`/${locale}/stylist?item=${encodeURIComponent(i.id)}`} className="wc-link wc-hit !justify-start">{t.wardrobe.whatWith}</Link>
                  <button type="button" className="wc-x" onClick={() => removeItem(i.id)} aria-label={`${t.wardrobe.remove}: ${i.name}`} title={t.wardrobe.remove}>×</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="wc-muted">{t.wardrobe.emptyItems}</p>
        )}
      </section>

      <section className="wc-panel grid gap-4 md:grid-cols-[200px_1fr]">
        <label className="wc-drop aspect-square">
          {draft.img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img width={600} height={600} src={draft.img} alt="" />
          ) : (
            <span className="wc-muted text-sm">{t.wardrobe.photo}</span>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} aria-label={t.wardrobe.photo} />
        </label>
        <div className="grid content-start gap-3">
          <h2 className="wc-h3">{t.wardrobe.add}</h2>
          <label className="grid gap-1 text-sm">{t.wardrobe.name}<input className="wc-input" value={draft.name} maxLength={40} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
          <div className="grid gap-1 text-sm">
            <span>{t.wardrobe.kindQ}</span>
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => <button key={k} type="button" className="wc-chip" aria-pressed={draft.kind === k} onClick={() => setDraft({ ...draft, kind: k })}>{t.kind[k]}</button>)}
            </div>
          </div>
          <div className="grid gap-1 text-sm">
            <span>{x.who.label}</span>
            <div className="flex flex-wrap gap-2">
              {(["f", "m", "u"] as const).map((g) => <button key={g} type="button" className="wc-chip" aria-pressed={draft.gender === g} onClick={() => setDraft({ ...draft, gender: g })}>{x.who[g]}</button>)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="wc-btn" onClick={save} disabled={!draft.img || !draft.name.trim()}>{t.wardrobe.save}</button>
            <span className="wc-muted text-xs">{t.wardrobe.localOnly} {t.wardrobe.addHint}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
