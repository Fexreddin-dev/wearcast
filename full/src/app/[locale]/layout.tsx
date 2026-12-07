import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";
import "../globals.css";
import "@/components/store/store.css";
import "@/components/store/showcase.css";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getStore } from "@/i18n/store";
import ThemeKeeper from "@/components/ThemeKeeper";
import SiteHeader from "@/components/store/SiteHeader";
import SiteFooter from "@/components/store/SiteFooter";
import { StoreProvider } from "@/components/store/state";
import { demoCatalog } from "@/lib/store/catalog";
import { Suspense } from "react";
import { wardrobeSeed } from "@/lib/store/seed";
import { headerUser } from "@/lib/store/access";
import type { Locale } from "@/i18n/config";
import type { StoreDict } from "@/i18n/store";
import PageMotion from "@/components/store/PageMotion";
import { getShowcase } from "@/i18n/showcase";
import { CART_ON } from "@/lib/store/mode";

async function HeaderSlot({ locale, t, theme }: { locale: Locale; t: StoreDict; theme: { toLight: string; toDark: string } }) {
  const who = await headerUser();
  return <SiteHeader locale={locale} t={t} theme={theme} signedIn={who.signedIn} staff={who.staff} />;
}

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin", "latin-ext"], weight: ["400", "500"] });

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://wearcast-az.netlify.app";

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const L = isLocale(locale) ? locale : "en";
  const t = getStore(L);
  const lead = CART_ON ? t.home.lead : getShowcase(L).lead;
  return {
    metadataBase: new URL(SITE),
    title: { default: `WearCast · ${t.home.title}`, template: "%s · WearCast" },
    description: lead,
    alternates: { canonical: `/${locale}`, languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
    openGraph: { title: `WearCast · ${t.home.title}`, description: lead, siteName: "WearCast", images: ["/assets/demo/looks/m2-09.webp"], type: "website" },
    twitter: { card: "summary_large_image", title: `WearCast · ${t.home.title}`, description: lead, images: ["/assets/demo/looks/m2-09.webp"] },
  };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// 7 Dec: the host (Netlify) writes an HTML comment plus line breaks into <head>; React's hydration of <head> fails on them
// (#418, the whole page re-rendered on the client). Those foreign nodes are taken out before hydration starts.
const themeScript = `(function(){try{var t=localStorage.getItem('wc-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}try{var n=document.head.firstChild;while(n){var x=n.nextSibling;if(n.nodeType===8||(n.nodeType===3&&!n.data.trim()))n.parentNode.removeChild(n);n=x}}catch(e){}})();`;

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const t = getStore(locale);
  const seed = wardrobeSeed(demoCatalog(), locale);

  return (
    <html lang={locale} className={`${inter.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <head>
        <Script id="wc-theme-init" strategy="beforeInteractive">{themeScript}</Script>
      </head>
      <body className="wc-store">
        <a href="#main" className="wc-skip">{t.nav.skip}</a>
        <ThemeKeeper />
        <StoreProvider seed={seed}>
          <Suspense fallback={<SiteHeader locale={locale} t={t} theme={dict.theme} signedIn={false} staff={false} />}>
            <HeaderSlot locale={locale} t={t} theme={dict.theme} />
          </Suspense>
          <main id="main">{children}</main>
          <PageMotion />
          <SiteFooter locale={locale} t={t} />
        </StoreProvider>
      </body>
    </html>
  );
}
