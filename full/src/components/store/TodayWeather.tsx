import Link from "next/link";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import { fmt } from "@/i18n/store";
import { getShowcase } from "@/i18n/showcase";
import { BAND_OF, BAND_WARMTH, type Item, type Look, type Season, type Shop } from "@/lib/store/types";
import { itemSet, lookSet } from "@/lib/store/img";
import { getWeather, type Weather } from "@/lib/wardrobe/weather";
import { cardOf } from "./LookCard";

type Sky = "clear" | "clouds" | "rain" | "wind" | "cold" | "snow" | "fog";

function skyOf(w: Weather): Sky {
  const d = w.afternoon;
  const all = [w.morning, w.afternoon, w.evening];
  const s = all.map((p) => p.sky);
  if (s.includes("Snow")) return "snow";
  if (s.some((x) => x === "Rain" || x === "Drizzle" || x === "Thunderstorm") || Math.max(...all.map((p) => p.rain)) >= 55) return "rain";
  if (Math.max(...all.map((p) => p.wind)) >= 9) return "wind";
  if (["Mist", "Fog", "Haze"].includes(d.sky)) return "fog";
  if (d.temp <= 4) return "cold";
  return d.sky === "Clear" ? "clear" : "clouds";
}

const seasonNow = (): Season => {
  const m = new Date().getMonth();
  return m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn";
};

/** The look of the day: closest to today's warmth, one model a day (women and men take turns), never one already on show above. */
function pick(looks: Look[], skip: string[], temp: number | null) {
  const day = Math.floor(Date.now() / 864e5);
  const pool = looks.filter((l) => !skip.includes(l.id));
  let fit: Look[];
  if (temp === null) fit = pool.filter((l) => l.season === seasonNow());
  else {
    const want = BAND_WARMTH[BAND_OF(temp)];
    const best = Math.min(...pool.map((l) => Math.abs(BAND_WARMTH[l.band] - want)));
    fit = pool.filter((l) => Math.abs(BAND_WARMTH[l.band] - want) <= best);
  }
  if (!fit.length) fit = pool.length ? pool : looks;
  const g = day % 2 ? "f" : "m";
  const own = fit.filter((l) => l.gender === g);
  const list = own.length ? own : fit;
  return list[day % list.length];
}

/** What to wear, read from the day: the coldest part sets the layer, the highest rain and wind the rest. */
function tipsOf(w: Weather) {
  const all = [w.morning, w.afternoon, w.evening];
  const low = Math.min(...all.map((p) => p.temp));
  const rain = Math.max(...all.map((p) => p.rain));
  const wind = Math.max(...all.map((p) => p.wind));
  return {
    layer: low <= 4 ? 0 : low <= 12 ? 1 : low <= 18 ? 2 : low <= 25 ? 3 : 4,
    rain: rain >= 50 ? 0 : rain >= 25 ? 1 : 2,
    wind: wind >= 9 ? 0 : wind >= 5 ? 1 : 2,
  };
}

const ICON: Record<"layer" | "rain" | "wind", string> = {
  layer: "M12 7.5a1.9 1.9 0 1 1 1.9 1.9c-.9.4-1.9.9-1.9 1.9l8.4 6.1a.9.9 0 0 1-.5 1.6H4.1a.9.9 0 0 1-.5-1.6L12 11.3",
  rain: "M12 3.5a8.5 8.5 0 0 1 8.5 8.5h-17A8.5 8.5 0 0 1 12 3.5Zm0 8.5v6.5a2 2 0 0 1-4 0",
  wind: "M3 8.5h10.5a2.75 2.75 0 1 0-2.75-2.75M3 12.5h14.5a2.75 2.75 0 1 1-2.75 2.75M3 16.5h6",
};

function Scene({ sky }: { sky: Sky }) {
  return (
    <div className={`wc-wx ${sky}`} aria-hidden="true">
      <span className="sun" />
      <span className="cloud c1" />
      <span className="cloud c2" />
      <span className="cloud c3" />
      {(sky === "rain" || sky === "snow") && (
        <span className="drops">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ["--d" as string]: i }} />)}</span>
      )}
      {sky === "wind" && <span className="gusts"><i /><i /><i /></span>}
    </div>
  );
}

export async function TodayWeather({ locale, t, looks, items, shops, skip }: { locale: Locale; t: StoreDict; looks: Look[]; items: Map<string, Item>; shops: Map<string, Shop>; skip: string[] }) {
  await connection();
  const sc = getShowcase(locale);
  let w: Weather | null = null;
  try {
    w = await Promise.race([getWeather("Baku"), new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 3500))]);
  } catch {
    w = null;
  }
  const sky: Sky = w ? skyOf(w) : "clouds";
  const l = pick(looks, skip, w ? w.afternoon.temp : null);
  const k = l ? cardOf(l, items, shops, t, locale) : null;
  const rain = w ? Math.max(w.morning.rain, w.afternoon.rain, w.evening.rain) : 0;
  const wind = w ? Math.max(w.morning.wind, w.afternoon.wind, w.evening.wind) : 0;

  return (
    <div className="wc-today">
      <div className="now">
        <Scene sky={sky} />
        <div className="info">
          <span className="k">{sc.today}</span>
          {w ? (
            <>
              <p className="big"><span className="deg">{w.afternoon.temp}<span className="o">°</span></span><span className="sky">{sc.wx[sky]}</span></p>
              <p className="meta">{fmt(sc.rainP, { n: rain })} · {fmt(sc.windMs, { n: wind })}</p>
              <ul className="parts">
                {([["m", w.morning], ["a", w.afternoon], ["e", w.evening]] as const).map(([p, d]) => (
                  <li key={p}><span>{sc.parts[p]}</span><strong>{d.temp}°</strong></li>
                ))}
              </ul>
            </>
          ) : (
            <p className="meta">{sc.wxNa}</p>
          )}
          <Link href={`/${locale}/looks?wx=1`} className="wc-link go">{sc.todayGo} →</Link>
          {w && (() => {
            const tp = tipsOf(w);
            return (
              <div className="tips">
                <p className="k">{sc.wearT}</p>
                <ul>
                  {(["layer", "rain", "wind"] as const).map((x) => (
                    <li key={x}>
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={ICON[x]} /></svg>
                      <span><b>{sc.wearL[x]}</b>{sc.wear[x][tp[x]]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}
        </div>
      </div>
      {l && k && (
        <Link href={`/${locale}/looks/${l.id}`} className="pick">
          <span className="ph">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.img} {...lookSet(l.img)} sizes="(max-width: 767px) 34vw, 200px" width={l.w} height={l.h} alt="" loading="lazy" decoding="async" />
          </span>
          <span className="cap">
            {k.pieces?.length ? (
              <span className="pcs" aria-hidden="true" style={{ ["--n" as string]: Math.min(4, k.pieces.length), ["--c" as string]: k.pieces.length >= 4 ? 2 : k.pieces.length }}>
                {k.pieces.slice(0, 4).map((p, j) => (
                  <span key={p.id} className="pc" style={{ ["--j" as string]: j }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.img} {...itemSet(p.img)} width={160} height={200} alt="" loading="lazy" decoding="async" />
                  </span>
                ))}
              </span>
            ) : null}
            <span className="txt">
            <span className="k">{sc.todayPick}</span>
            <span className="wc-h3">{k.title}</span>
            <span className="wc-muted text-sm">{k.wx && <span className="wc-wxtag">{k.wx}</span>}{k.sub}</span>
            <span className="font-medium">{k.was ? <span className="wc-deal"><s>{k.was} ₼</s>{k.price} ₼</span> : `${k.price} ₼`}</span>
            {w && <span className="why">{sc.wxWhy}</span>}
            </span>
          </span>
        </Link>
      )}
    </div>
  );
}

export function TodayWeatherSkeleton() {
  return (
    <div className="wc-today" aria-hidden="true">
      <div className="now wc-skel" />
      <div className="pick wc-skel" />
    </div>
  );
}
