"use client";

import { lookSet } from "@/lib/store/img";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import { frameSrc } from "@/lib/store/live";

export interface RoomLook { id: string; img: string; title: string; items: string[]; live?: number }
export interface RoomModel { id: string; who: "m" | "f"; img: string; looks: RoomLook[] }
interface MyAvatar { id: string; name: string; base: string; height?: number; weight?: number; photo?: string; shape?: string }

/** s29: faceless body forms (first step to the user's own avatar): only the body size is shown, no face */
const SHAPES: Record<"m" | "f", string[]> = { m: ["slim", "average", "athletic", "broad", "belly"], f: ["slim", "average", "pear", "hourglass", "full"] };
const shapeSrc = (who: "m" | "f", k: string) => `/assets/avatars/shapes/${who}-${k}.webp`;

const KEY = "wc-avatars";
const read = (): MyAvatar[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as MyAvatar[]; } catch { return []; } };
const write = (a: MyAvatar[]) => { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch { return false; } };

function findAsked(models: RoomModel[], items: string[], look: string | null) {
  if (!items.length && !look) return null;
  for (const m of models) {
    const l = m.looks.find((l) => l.id === look || (items.length > 0 && items.every((i) => l.items.includes(i))));
    if (l) return { model: m.id, look: l.id };
  }
  return { model: "", look: "" };
}

/** Small copy of the user's own photo, kept only in this browser (never uploaded). */
async function shrink(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  const im = new Image();
  await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = url; });
  const s = Math.min(1, 520 / Math.max(im.width, im.height));
  const c = document.createElement("canvas");
  c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
  c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/jpeg", 0.8);
}

/**
 * Avatar room: pick a ready model or make your own (name, height, weight, own photo that stays on this device),
 * then dress it in looks already made for that model. The model breathes; where a second pose exists, a tap on the
 * model changes it with real in-between frames. A look not yet made for this model is shown as "being made".
 */
export default function AvatarRoom({ t, locale, models, want }: { t: StoreDict; locale: Locale; models: RoomModel[]; want: { items: string[]; look: string | null } }) {
  const x = t.x.avatar;
  const [mine, setMine] = useState<MyAvatar[]>([]);
  const [cur, setCur] = useState<string>(models[0]?.id ?? "");
  const [look, setLook] = useState<string | null>(null);
  const [frame, setFrame] = useState(0);
  const [form, setForm] = useState<{ open: boolean; name: string; base: string; height: string; weight: string; photo?: string; shape?: string }>({ open: false, name: "", base: models[0]?.id ?? "", height: "", weight: "" });
  const raf = useRef<number | null>(null);

  const byId = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);
  const my = mine.find((a) => a.id === cur);
  const model = byId.get(my ? my.base : cur) ?? models[0];

  // the look the wardrobe asked for: on this model if made, else the model that has it
  const asked = useMemo(() => findAsked(models, want.items, want.look), [models, want.items, want.look]);

  useEffect(() => {
    setMine(read()); // eslint-disable-line react-hooks/set-state-in-effect -- read this device's avatars once
    if (asked?.model) { setCur(asked.model); setLook(asked.look); }
  }, [asked]);
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);
  // warm the pose frames of the chosen look so the first tap moves at once
  useEffect(() => {
    const l = model?.looks.find((x) => x.id === look);
    if (!l?.live) return;
    for (let k = 1; k < l.live; k++) { const im = new Image(); im.src = frameSrc(l.id, k); }
  }, [look, model]);

  const shown = model?.looks.find((l) => l.id === look) ?? null;
  const pic = shown ? (shown.live && frame > 0 ? frameSrc(shown.id, frame) : shown.img) : my?.shape && model ? shapeSrc(model.who, my.shape) : model?.img;
  // s29 dressing: the new look is drawn over the old one from head to toe behind a thin band of light (no blur, no fade)
  const [under, setUnder] = useState<string | undefined>(undefined);
  const last = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (frame > 0) { last.current = pic; return; }
    if (last.current && last.current !== pic && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setUnder(last.current);
    last.current = pic;
  }, [pic, frame]);
  // 7 Dec (owner video): the band only starts once the new picture is decoded, so the change happens under the band
  // and nothing pops in after it has reached the feet
  const [loaded, setLoaded] = useState<string | undefined>(undefined);
  const picEl = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = picEl.current;
    if (el?.complete && el.naturalWidth > 0) setLoaded(pic); // picture already in cache
  }, [pic]);

  function pose() {
    if (!shown?.live || raf.current) return;
    const last = shown.live - 1;
    const to = frame >= last ? 0 : last;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setFrame(to);
    const dir = to > frame ? 1 : -1;
    let k = frame, prev = 0;
    const tick = (ts: number) => {
      if (ts - prev >= 70) { prev = ts; k += dir; setFrame(k); if (k === to) { raf.current = null; return; } }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }

  function save() {
    if (!form.name.trim()) return;
    const a: MyAvatar = { id: `a${Date.now().toString(36)}`, name: form.name.trim().slice(0, 30), base: form.base, ...(Number(form.height) ? { height: Number(form.height) } : {}), ...(Number(form.weight) ? { weight: Number(form.weight) } : {}), ...(form.photo ? { photo: form.photo } : {}), ...(form.shape ? { shape: form.shape } : {}) };
    const next = [...mine, a];
    if (!write(next)) write(next.map(({ photo: _p, ...r }) => r)); // eslint-disable-line @typescript-eslint/no-unused-vars -- photo too big for this browser: keep the rest
    setMine(read());
    setCur(a.id); setLook(null); setFrame(0);
    setForm({ open: false, name: "", base: form.base, height: "", weight: "", shape: undefined });
  }
  function remove(id: string) {
    const next = mine.filter((a) => a.id !== id);
    write(next); setMine(next);
    if (cur === id) setCur(models[0]?.id ?? "");
  }

  return (
    <div className="wc-room">
      <div className="wc-room-stage">
        <button type="button" className={`wc-room-model${under && loaded !== pic ? " wait" : ""}`} onClick={pose} aria-label={shown?.live ? t.x.hero.pose : (my?.name || shown?.title || x.title)} disabled={!shown?.live}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {under && <img className="under" src={under} alt="" width={453} height={1400} aria-hidden="true" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={pic} ref={picEl} onLoad={() => setLoaded(pic)} className={under ? "dress" : undefined} src={pic} alt={shown?.title ?? ""} fetchPriority="high" width={453} height={1400} onAnimationEnd={(e) => { if (e.animationName === "wc-room-dress") setUnder(undefined); }} />
          {under && <span key={`l${pic}`} className="wc-room-light" aria-hidden="true" />}
        </button>
        {my && <p className="wc-room-name">{my.name}{my.height ? ` · ${my.height} ${x.height.includes("sm") ? "sm" : "cm"}` : ""}</p>}
        {asked && !asked.model && <p className="wc-room-note" role="status">{x.queuedNote}</p>}
      </div>

      <div className="grid content-start gap-8">
        <section className="grid gap-3" aria-labelledby="r-pick">
          <h2 id="r-pick" className="wc-h3">{x.pick}</h2>
          <ul className="wc-room-picks">
            {models.map((m) => (
              <li key={m.id}>
                <button type="button" className="wc-room-pick" aria-pressed={cur === m.id} onClick={() => { setCur(m.id); setLook(null); setFrame(0); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.img} {...lookSet(m.img)} sizes="96px" alt="" width={120} height={180} loading="lazy" decoding="async" />
                  <span className="sr-only">{x.base} {m.id}</span>
                </button>
              </li>
            ))}
            {mine.map((a) => (
              <li key={a.id} className="relative">
                <button type="button" className="wc-room-pick" aria-pressed={cur === a.id} onClick={() => { setCur(a.id); setLook(null); setFrame(0); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.photo ?? (a.shape && byId.get(a.base) ? shapeSrc(byId.get(a.base)!.who, a.shape) : byId.get(a.base)?.img)} alt="" width={120} height={180} loading="lazy" />
                  <span className="lbl">{a.name}</span>
                </button>
                <button type="button" className="wc-room-x" aria-label={`${x.undress}: ${a.name}`} onClick={() => remove(a.id)}>×</button>
              </li>
            ))}
            <li>
              <button type="button" className="wc-room-pick add" aria-expanded={form.open} onClick={() => setForm({ ...form, open: !form.open })}>+<span className="sr-only">{x.make}</span></button>
            </li>
          </ul>
          {form.open && (
            <form className="wc-panel grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
              <h3 className="font-medium">{x.make}</h3>
              <div className="flex flex-wrap gap-3">
                <label className="grid gap-1 text-sm">{x.name}<input className="wc-input !w-44" value={form.name} maxLength={30} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label className="grid gap-1 text-sm">{x.height}<input className="wc-input !w-24" type="number" min={100} max={230} inputMode="numeric" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} /></label>
                <label className="grid gap-1 text-sm">{x.weight}<input className="wc-input !w-24" type="number" min={30} max={200} inputMode="numeric" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></label>
              </div>
              <div className="grid gap-2 text-sm">
                <span>{x.base}</span>
                <div className="flex flex-wrap gap-2">
                  {models.map((m) => (
                    <button key={m.id} type="button" className="wc-room-pick sm" aria-pressed={form.base === m.id} onClick={() => setForm({ ...form, base: m.id, shape: byId.get(form.base)?.who === m.who ? form.shape : undefined })}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.img} alt={`${x.base} ${m.id}`} width={60} height={90} loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>
              {(() => { const who = byId.get(form.base)?.who ?? "f"; return (
                <div className="grid gap-2 text-sm">
                  <span>{x.shape}</span>
                  <div className="wc-shapes">
                    {SHAPES[who].map((k) => (
                      <button key={k} type="button" className="wc-shape" aria-pressed={form.shape === k} onClick={() => setForm({ ...form, shape: form.shape === k ? undefined : k })}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={shapeSrc(who, k)} alt="" width={64} height={150} loading="lazy" />
                        <span>{x.shapes[k as keyof typeof x.shapes]}</span>
                      </button>
                    ))}
                  </div>
                  <p className="wc-muted text-xs">{x.shapeNote}</p>
                </div>); })()}
              <label className="wc-drop h-40 w-28">
                {form.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.photo} alt="" width={200} height={300} />
                ) : <span className="px-2 text-center text-xs">{x.photo}<br /><span className="wc-muted">{t.panel.optional}</span></span>}
                <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={x.photo} onChange={async (e) => { const f = e.target.files?.[0]; if (f) setForm({ ...form, photo: await shrink(f) }); }} />
              </label>
              <p className="wc-muted text-xs">{x.photoNote}</p>
              <button className="wc-btn w-fit">{x.save}</button>
            </form>
          )}
        </section>

        <section className="grid gap-3" aria-labelledby="r-wear">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="r-wear" className="wc-h3">{x.wear}</h2>
            {look && <button type="button" className="wc-link text-sm" onClick={() => { setLook(null); setFrame(0); }}>{x.undress}</button>}
          </div>
          {!model?.looks.length ? <p className="wc-muted">{x.none}</p> : (
            <ul className="wc-room-looks">
              {model.looks.map((l) => (
                <li key={l.id}>
                  <button type="button" className="wc-room-look" aria-pressed={look === l.id} onClick={() => { setLook(l.id); setFrame(0); }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.img} {...lookSet(l.img)} sizes="96px" alt="" width={120} height={180} loading="lazy" decoding="async" />
                    <span className="text-xs">{l.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {shown && <Link href={`/${locale}/looks/${shown.id}`} className="wc-btn w-fit">{t.look.open}</Link>}
        </section>
      </div>
    </div>
  );
}
