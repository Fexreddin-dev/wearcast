"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { locales, type Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import { BagCount, SavedCount } from "./state";
import { CART_ON } from "@/lib/store/mode";
import { getShowcase } from "@/i18n/showcase";
import { Heart } from "./Showcase";
import ThemeToggle from "@/components/ThemeToggle";

export default function SiteHeader({ locale, t, theme, signedIn, staff }: { locale: Locale; t: StoreDict; theme: { toLight: string; toDark: string }; signedIn: boolean; staff: boolean }) {
  const path = usePathname() || `/${locale}`;
  const [open, setOpen] = useState(false);
  const rest = path.split("/").slice(2).join("/");
  const links = [
    { href: `/${locale}/looks`, label: t.nav.looks },
    { href: `/${locale}/shops`, label: t.nav.shops },
    { href: `/${locale}/wardrobe`, label: t.nav.wardrobe },
    { href: `/${locale}/avatar`, label: t.x.avatar.title },
    { href: `/${locale}/stylist`, label: t.nav.stylist },
  ];
  const active = (h: string) => path === h || path.startsWith(`${h}/`);

  // 7 Dec: the header tightens once the page has moved (an observer on a marker at the very top, no scroll listener)
  const top = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => document.documentElement.classList.toggle("wc-scrolled", !e.isIntersecting));
    io.observe(el);
    return () => { io.disconnect(); document.documentElement.classList.remove("wc-scrolled"); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
    <span ref={top} className="wc-top-sentinel" aria-hidden />
    <header className="wc-head">
      <div className="wc-wrap wc-head-in">
        <Link href={`/${locale}`} className="wc-logo" onClick={() => setOpen(false)}>WearCast</Link>
        <nav className="wc-nav" aria-label={t.nav.menu}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}>{l.label}</Link>
          ))}
        </nav>
        <div className="wc-head-r">
          <div className="wc-lang" aria-label={t.common.lang}>
            {locales.map((l) => (
              <a key={l} href={`/${l}${rest ? `/${rest}` : ""}`} aria-current={l === locale ? "true" : undefined} lang={l}>{l.toUpperCase()}</a>
            ))}
          </div>
          <ThemeToggle toLight={theme.toLight} toDark={theme.toDark} plain />
          {staff && <Link href={`/${locale}/admin`} className="wc-icon max-lg:!hidden">{"Admin"}</Link>}
          {!signedIn && <Link href={`/${locale}/login`} className="wc-icon max-lg:!hidden">{t.nav.signIn}</Link>}
          {CART_ON ? (
            <Link href={`/${locale}/cart`} className="wc-icon" aria-label={t.nav.cart}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              <BagCount />
            </Link>
          ) : (
            <Link href={`/${locale}/saved`} className="wc-icon" aria-label={getShowcase(locale).saved} aria-current={active(`/${locale}/saved`) ? "page" : undefined}>
              <Heart />
              <SavedCount />
            </Link>
          )}
          <button className="wc-icon wc-burger" aria-expanded={open} aria-controls="wc-sheet" aria-label={open ? t.nav.close : t.nav.menu} onClick={() => setOpen((o) => !o)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <div className="wc-sheet" id="wc-sheet">
          {links.map((l) => (
            <Link key={l.href} className="big" href={l.href} onClick={() => setOpen(false)} aria-current={active(l.href) ? "page" : undefined}>{l.label}</Link>
          ))}
          <Link className="big" href={`/${locale}/for-shops`} onClick={() => setOpen(false)}>{t.nav.forShops}</Link>
          {!signedIn && <Link className="big" href={`/${locale}/login`} onClick={() => setOpen(false)}>{t.nav.signIn}</Link>}
          {staff && <Link className="big" href={`/${locale}/admin`} onClick={() => setOpen(false)}>Admin</Link>}
          <div className="mt-6 flex gap-2">
            {locales.map((l) => (
              <a key={l} className={`wc-chip ${l === locale ? "on" : ""}`} href={`/${l}${rest ? `/${rest}` : ""}`} lang={l}>{l.toUpperCase()}</a>
            ))}
          </div>
        </div>
      )}
    </header>
    </>
  );
}
