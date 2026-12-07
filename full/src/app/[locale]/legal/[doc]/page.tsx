import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { DOCS, legal, type Doc } from "@/i18n/legal";
import { SUPPORT } from "@/components/store/SiteFooter";

export function generateStaticParams() {
  return locales.flatMap((locale) => DOCS.map((doc) => ({ locale, doc })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/legal/[doc]">): Promise<Metadata> {
  const { locale, doc } = await params;
  if (!isLocale(locale) || !DOCS.includes(doc as Doc)) return {};
  return { title: legal(locale, doc as Doc).title, alternates: { canonical: `/${locale}/legal/${doc}` } };
}

export default async function LegalPage({ params }: PageProps<"/[locale]/legal/[doc]">) {
  const { locale, doc } = await params;
  if (!isLocale(locale) || !DOCS.includes(doc as Doc)) notFound();
  const p = legal(locale, doc as Doc);
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid max-w-3xl gap-8 py-12">
      <nav className="flex flex-wrap gap-2" aria-label={t.common.help}>
        {DOCS.map((d) => (
          <Link key={d} href={`/${locale}/legal/${d}`} className="wc-chip" aria-current={d === doc ? "page" : undefined} aria-pressed={d === doc}>
            {legal(locale, d).title}
          </Link>
        ))}
      </nav>
      <h1 className="wc-h2">{p.title}</h1>
      {p.parts.map(([h, b]) => (
        <section key={h} className="grid gap-2">
          <h2 className="wc-h3">{h}</h2>
          <p className="wc-muted leading-relaxed">{b}</p>
        </section>
      ))}
      <p className="text-sm">
        {t.common.support}: <a className="wc-link" href={`mailto:${SUPPORT}`}>{SUPPORT}</a>
      </p>
    </div>
  );
}
