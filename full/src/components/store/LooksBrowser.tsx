"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { fmt, type StoreDict } from "@/i18n/store";
import { BAND_OF, BAND_WARMTH, OCCS, SEASONS, type Band, type Occ, type Season } from "@/lib/store/types";
import LookCard, { type CardLook } from "./LookCard";

export interface BrowseLook extends CardLook { occ: Occ[]; season: Season; band: Band; gender: "m" | "f" }

const PRICES = [60, 100, 150];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="wc-chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}

/** The looks grid: newest first; filters for who, place, season, price; weather is optional (off by default). */
export default function LooksBrowser({ looks, t, locale }: { looks: BrowseLook[]; t: StoreDict; locale: Locale }) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [who, setWho] = useState<"" | "m" | "f">((sp.get("who") as "m" | "f") || "");
  const [occ, setOcc] = useState<Occ | "">((sp.get("occ") as Occ) || "");
  const [season, setSeason] = useState<Season | "">((sp.get("season") as Season) || "");
  const [price, setPrice] = useState<number>(Number(sp.get("price")) || 0);
  const [wx, setWx] = useState<{ on: boolean; temp?: number; fail?: boolean; busy?: boolean }>({ on: false });
  // the home page's "looks for this weather" link opens the grid with the weather filter on
  useEffect(() => {
    if (sp.get("wx") === "1") weather(); // once, from the link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const q = new URLSearchParams();
    if (who) q.set("who", who);
    if (occ) q.set("occ", occ);
    if (season) q.set("season", season);
    if (price) q.set("price", String(price));
    const s = q.toString();
    router.replace(s ? `${path}?${s}` : path, { scroll: false });
  }, [who, occ, season, price, path, router]);

  async function weather() {
    if (wx.on) return setWx({ on: false });
    setWx({ on: false, busy: true });
    try {
      const r = await fetch("/api/store/weather?city=Baku");
      if (!r.ok) throw new Error();
      const j = (await r.json()) as { temp: number };
      setWx({ on: true, temp: j.temp });
    } catch {
      setWx({ on: false, fail: true });
    }
  }

  const shown = useMemo(() => {
    let r = looks.filter((l) => (!who || l.gender === who) && (!occ || l.occ.includes(occ)) && (!season || l.season === season) && (!price || l.price <= price));
    if (wx.on && wx.temp !== undefined) {
      const want = BAND_WARMTH[BAND_OF(wx.temp)];
      r = r.filter((l) => Math.abs(BAND_WARMTH[l.band] - want) <= 1).sort((a, b) => Math.abs(BAND_WARMTH[a.band] - want) - Math.abs(BAND_WARMTH[b.band] - want));
    }
    // keep the order, but never the same model twice in a row: take the next look whose model differs from the last one
    const who2 = (id: string) => looks.find((x) => x.id === id)?.model ?? id.split("-")[0];
    const left = [...r];
    const out: typeof r = [];
    while (left.length) {
      const prev = out.length ? who2(out[out.length - 1].id) : "";
      const prev2 = out.length > 1 ? who2(out[out.length - 2].id) : "";
      let i = left.findIndex((x) => who2(x.id) !== prev && who2(x.id) !== prev2);
      if (i < 0) i = left.findIndex((x) => who2(x.id) !== prev);
      out.push(...left.splice(Math.max(0, i), 1));
    }
    return out;
  }, [looks, who, occ, season, price, wx]);

  // 14 at a time: on 4 columns that is 4 full rows (rows 3 and 4 carry a wide model + set card, below the first
  // screen so its big set picture never becomes the LCP), on the
  // 3-column phone the wide card takes its own row and the 12 others fill 4 rows; no card is left alone
  const [more, setMore] = useState(14);
  const [key, setKey] = useState("");
  const fkey = `${who}|${occ}|${season}|${price}|${wx.on}`;
  if (fkey !== key) { setKey(fkey); setMore(14); }
  const page = shown.slice(0, more);

  const reset = () => { setWho(""); setOcc(""); setSeason(""); setPrice(0); setWx({ on: false }); };

  return (
    <div className="grid gap-6">
      <div className="grid gap-3" role="group" aria-label={t.filters.place}>
        <div className="wc-rail" aria-label={t.filters.who}>
          <Chip on={!who} onClick={() => setWho("")}>{t.filters.any}</Chip>
          <Chip on={who === "f"} onClick={() => setWho("f")}>{t.filters.women}</Chip>
          <Chip on={who === "m"} onClick={() => setWho("m")}>{t.filters.men}</Chip>
          <span className="mx-1 w-px self-stretch bg-[var(--line)]" aria-hidden="true" />
          {OCCS.map((o) => <Chip key={o} on={occ === o} onClick={() => setOcc(occ === o ? "" : o)}>{t.occ[o]}</Chip>)}
        </div>
        <div className="wc-rail">
          {SEASONS.map((s) => <Chip key={s} on={season === s} onClick={() => setSeason(season === s ? "" : s)}>{t.season[s]}</Chip>)}
          <span className="mx-1 w-px self-stretch bg-[var(--line)]" aria-hidden="true" />
          {PRICES.map((p) => <Chip key={p} on={price === p} onClick={() => setPrice(price === p ? 0 : p)}>{fmt(t.filters.upTo, { n: p })}</Chip>)}
          <span className="mx-1 w-px self-stretch bg-[var(--line)]" aria-hidden="true" />
          <Chip on={wx.on} onClick={weather}>{wx.busy ? t.common.loading : wx.on ? fmt(t.filters.weatherOn, { t: wx.temp ?? "" }) : t.filters.weather}</Chip>
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="wc-muted" aria-live="polite">{fmt(t.filters.count, { n: shown.length })}{wx.fail ? ` · ${t.filters.weatherFail}` : ""}</span>
          {(who || occ || season || price || wx.on) && <button type="button" className="wc-link" onClick={reset}>{t.filters.reset}</button>}
        </div>
      </div>
      {shown.length ? (
        <div className="wc-grid four">
          {page.map((l, i) => <LookCard key={l.id} c={l} locale={locale} eager={i < 6} wide={i % 14 === 8 || i % 14 === 13} />)}
        </div>
      ) : null}
      {shown.length > page.length ? (
        <button type="button" className="wc-btn ghost justify-self-center" onClick={() => setMore((m) => m + 14)}>
          {t.x.wardrobe.more} · {shown.length - page.length}
        </button>
      ) : null}
      {shown.length ? null : (
        <div className="wc-panel grid justify-items-start gap-3">
          <p>{t.filters.none}</p>
          <button type="button" className="wc-btn sm" onClick={reset}>{t.filters.reset}</button>
        </div>
      )}
    </div>
  );
}
