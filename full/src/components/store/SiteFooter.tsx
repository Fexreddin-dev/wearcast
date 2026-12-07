import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import { demoCatalog } from "@/lib/store/catalog";

export const SUPPORT = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support.wearcast@gmail.com";

export default function SiteFooter({ locale, t }: { locale: Locale; t: StoreDict }) {
  const y = 2026;
  return (
    <footer className="wc-foot">
      <div className="wc-wrap wc-foot-in">
        <div className="grid gap-2">
          <span className="wc-logo">WearCast</span>
          <a href={`mailto:${SUPPORT}`} className="wc-muted">{SUPPORT}</a>
        </div>
        <nav aria-label="Footer">
          <Link href={`/${locale}/looks`}>{t.nav.looks}</Link>
          <Link href={`/${locale}/shops`}>{t.nav.shops}</Link>
          <Link href={`/${locale}/for-shops`}>{t.nav.forShops}</Link>
          <Link href={`/${locale}/legal/help`}>{t.common.help}</Link>
          <Link href={`/${locale}/legal/privacy`}>{t.common.privacy}</Link>
          <Link href={`/${locale}/legal/terms`}>{t.common.terms}</Link>
          <Link href={`/${locale}/legal/refund`}>{t.common.refund}</Link>
        </nav>
        <p className="wc-muted w-full text-xs">© {y} WearCast · {t.common.rights}{demoCatalog().demo ? ` · ${t.common.demoBanner}` : ""}</p>
      </div>
    </footer>
  );
}
