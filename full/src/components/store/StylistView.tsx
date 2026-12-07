"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { fmt, type StoreDict } from "@/i18n/store";
import { OCCS, type Occ } from "@/lib/store/types";
import { parseQuery, withThis, type SItem, type SLook } from "@/lib/store/stylist";
import { useStore, type OwnItem } from "./state";
import { SetBoard } from "./WardrobeView";
import { itemSet } from "@/lib/store/img";

/** "What can I wear with this?": answers from the visitor's wardrobe and from the shops, using plain rules. */
export default function StylistView({ t, locale, shopLooks, shopItems }: { t: StoreDict; locale: Locale; shopLooks: SLook[]; shopItems: SItem[] }) {
  const sp = useSearchParams();
  const { ready, items } = useStore();
  const [pick, setPick] = useState<string>(sp.get("item") ?? "");
  const [occ, setOcc] = useState<Occ | "">("");
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState(!!sp.get("item"));
  const shopMap = useMemo(() => new Map(shopItems.map((i) => [i.id, i])), [shopItems]);

  const all: SItem[] = useMemo(() => [...(items as SItem[]), ...shopItems.filter((s) => !items.some((i) => i.id === s.id))], [items, shopItems]);
  const base = all.find((i) => i.id === pick);
  const res = useMemo(() => (asked ? withThis(base, items as SItem[], shopLooks, shopMap, occ || undefined) : null), [asked, base, items, shopLooks, shopMap, occ]);

  function ask(e?: React.FormEvent) {
    e?.preventDefault();
    const p = parseQuery(q);
    if (p.occ) setOcc(p.occ);
    if (p.kind && !pick) {
      const hit = (items as SItem[]).find((i) => i.kind === p.kind);
      if (hit) setPick(hit.id);
    }
    setAsked(true);
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={ask} className="wc-panel grid gap-4">
        <label className="grid gap-1 text-sm">
          <span className="sr-only">{t.stylist.ask}</span>
          <input className="wc-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.stylist.placeholder} />
        </label>
        <div className="wc-rail" role="group" aria-label={t.filters.place}>
          {OCCS.map((o) => <button key={o} type="button" className="wc-chip" aria-pressed={occ === o} onClick={() => setOcc(occ === o ? "" : o)}>{t.occ[o]}</button>)}
        </div>
        <div className="grid gap-2">
          <span className="text-sm">{t.stylist.pick}</span>
          <div className="wc-rail">
            {ready && (items as SItem[]).map((i) => (
              <button key={i.id} type="button" onClick={() => setPick(pick === i.id ? "" : i.id)} aria-pressed={pick === i.id} className="wc-pickc" title={i.name} aria-label={i.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img width={600} height={600} src={i.img} {...itemSet(i.img)} sizes="(max-width: 640px) 45vw, 240px" alt="" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="wc-btn">{t.stylist.ask}</button>
          <span className="wc-muted text-xs">{t.stylist.rules}</span>
        </div>
      </form>

      {res && (
        <div className="grid gap-10" aria-live="polite">
          {occ && <p className="wc-muted">{fmt(t.stylist.for, { occ: t.occ[occ] })}</p>}
          <section className="grid gap-4">
            <h2 className="wc-h3">{t.x.stylist.mine}</h2>
            {res.mine.length ? (
              <div className="wc-rail">
                {res.mine.map((c) => (
                  <div key={c.key} className="wc-card wc-set w-56 shrink-0">
                    <div className="pic board"><SetBoard items={c.items as OwnItem[]} /></div>
                    <span className="s line-clamp-2">{c.items.map((i) => i.name).join(" · ")}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="wc-muted">{t.stylist.nothing}</p>
            )}
          </section>
          {res.pieces.length > 0 && (
            <section className="grid gap-4">
              <h2 className="wc-h3">{t.x.stylist.pieces}</h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {res.pieces.map((i) => {
                  const look = shopLooks.find((l) => l.items.includes(i.id));
                  const body = (
                    <>
                      <div className="wc-tile !aspect-square bg-[var(--card)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img width={600} height={600} src={i.img} {...itemSet(i.img)} sizes="(max-width: 640px) 45vw, 240px" alt="" loading="lazy" className="!object-contain p-3" />
                      </div>
                      <div className="row"><span className="s line-clamp-1">{i.name}</span>{i.price ? <span className="t">{i.price} ₼</span> : null}</div>
                    </>
                  );
                  return (
                    <li key={i.id} className="wc-card">
                      {look ? <Link href={`/${locale}/looks/${look.id}`} className="grid gap-2.5">{body}</Link> : body}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <section className="grid gap-4">
            <h2 className="wc-h3">{t.x.stylist.looks}</h2>
            {res.shops.length ? (
              <div className="wc-grid four">
                {res.shops.map(({ l, hit }) => (
                  <Link key={l.id} href={`/${locale}/looks/${l.id}`} className="wc-card">
                    <div className="pic">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img width={453} height={1400} className="m" src={l.img} alt="" loading="lazy" />
                    </div>
                    <span className="s line-clamp-2">{hit.map((i) => i.name).join(" · ")}</span>
                    {l.price ? <span className="t">{l.price} ₼</span> : null}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="wc-muted">{t.stylist.nothing}</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
