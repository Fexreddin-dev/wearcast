"use client";

import { useEffect, useState } from "react";
import { fmt } from "@/i18n/store";
import type { ShowcaseDict } from "@/i18n/showcase";
import { mapUrl, safeUrl, socialUrl, type ShopInfo } from "@/lib/store/mode";
export type { ShopInfo };
import { track, useStore } from "./state";


export function Heart({ on }: { on?: boolean }) {
  return (
    <svg className="wc-heart" width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.6 12 20 12 20z" />
    </svg>
  );
}

/** ♡ save a look. Pressed state is read from this device after mount, so the first paint matches the server. */
export function SaveButton({ look, sc, compact, className = "" }: { look: { id: string; shop: string }; sc: ShowcaseDict; compact?: boolean; className?: string }) {
  const { isSaved, toggleSave, toast, ready } = useStore();
  const on = ready && isSaved(look.id);
  const [pop, setPop] = useState(0);
  return (
    <button
      type="button"
      className={`${compact ? "wc-save" : "wc-btn ghost"} ${on ? "on" : ""} ${className}`}
      aria-pressed={on}
      aria-label={compact ? (on ? sc.unsave : sc.save) : undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = toggleSave(look);
        if (now) setPop((n) => n + 1);
        toast(now ? sc.savedToast : sc.removedToast);
      }}
    >
      <span key={pop} className={pop ? "pop" : ""}><Heart on={on} /></span>
      {!compact && <span>{on ? sc.isSaved : sc.save}</span>}
    </button>
  );
}

/** The shop's WearCast code: asked once per shop, kept on this device, copied with one tap. */
export function CodeBox({ shop, sc, discount }: { shop: string; sc: ShowcaseDict; discount?: number }) {
  const { codes, getCode, ready } = useStore();
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const [copied, setCopied] = useState(false);
  const code = ready ? codes[shop] : undefined;
  const off = discount && discount > 0 ? fmt(sc.codeOff, { n: discount }) : sc.codeOffPlain;
  if (!code)
    return (
      <div className="wc-code ask">
        <span className="off">{off}</span>
        <button type="button" className="wc-btn sm" disabled={busy} aria-busy={busy}
          onClick={async () => { setBusy(true); setFail(false); const c = await getCode(shop); setBusy(false); if (!c) setFail(true); }}>
          {sc.getCode}
        </button>
        {fail && <span className="text-xs" role="alert">{sc.codeFail}</span>}
      </div>
    );
  return (
    <div className="wc-code got" role="status">
      <span className="lab">{sc.code} · {off}</span>
      <span className="num" translate="no">{code}</span>
      <span className="how">{sc.codeHow}</span>
      <button type="button" className="wc-btn ghost sm" onClick={async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* no clipboard */ } }}>
        {copied ? sc.copied : sc.copy}
      </button>
    </div>
  );
}

const IG = <path d="M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM17 7h.01" />;
const TT = <path d="M14 4c.4 2.3 1.9 3.8 4.5 4v3c-1.7 0-3.2-.5-4.5-1.4V15a5 5 0 1 1-5-5h.5v3.1A2 2 0 1 0 11 15V4z" />;
const WA = <path d="M4.5 19.5l1.1-3.6A7.8 7.8 0 1 1 8.4 18.6zM9 8.6c.3 2.6 2.6 5 5.4 5.6l1.2-1.4-1.8-.9-.8.8c-1-.4-2-1.4-2.4-2.4l.8-.8-.9-1.8z" />;
const PIN = <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z" />;
const OUT = <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" />;
const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

/** Address, map, Instagram / TikTok / WhatsApp and the shop's own payment page: each shown only when the shop has it. */
export function ShopLinks({ s, sc, buy = true }: { s: ShopInfo; sc: ShowcaseDict; buy?: boolean }) {
  const map = mapUrl(s.address, s.map);
  const soc = (["instagram", "tiktok", "whatsapp"] as const)
    .map((k) => ({ k, href: socialUrl(k, s[k]) }))
    .filter((x) => x.href);
  const pay = buy ? safeUrl(s.buyUrl) : null;
  if (!map && !soc.length && !pay) return null;
  const label = { instagram: "Instagram", tiktok: "TikTok", whatsapp: "WhatsApp" };
  const ico = { instagram: IG, tiktok: TT, whatsapp: WA };
  return (
    <div className="wc-shoplinks">
      {s.address && (
        <p className="addr"><Icon d={PIN} /><span><span className="sr-only">{sc.address}: </span>{s.address}</span></p>
      )}
      <div className="row">
        {map && (
          <a className="wc-chipbtn" href={map} target="_blank" rel="noopener noreferrer"><Icon d={PIN} />{sc.map}</a>
        )}
        {soc.map(({ k, href }) => (
          <a key={k} className="wc-chipbtn" href={href!} target="_blank" rel="noopener noreferrer" aria-label={`${label[k]} · ${s.name}`}>
            <Icon d={ico[k]} /><span>{label[k]}</span>
          </a>
        ))}
      </div>
      {pay && (
        <div className="pay">
          <a className="wc-btn" href={pay} target="_blank" rel="noopener noreferrer">{sc.buyOnline}<Icon d={OUT} /></a>
          <span className="wc-muted text-xs">{sc.buyNote}</span>
        </div>
      )}
    </div>
  );
}

/** Counts one view of a shop page or a look for the shop's statistics. */
export function ViewTracker({ shop, look }: { shop: string; look?: string }) {
  useEffect(() => { track("view", shop, look); }, [shop, look]);
  return null;
}
