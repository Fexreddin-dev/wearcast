import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { isStaff } from "@/lib/store/access";
import AdminView from "@/components/store/AdminView";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

async function Gate({ locale }: { locale: Locale }) {
  const t = getStore(locale);
  if (!(await isStaff()))
    return (
      <div className="wc-panel grid justify-items-start gap-3">
        <p>{t.common.notFound}</p>
        <Link href={`/${locale}/login`} className="wc-btn sm">{t.nav.signIn}</Link>
      </div>
    );
  return <AdminView t={t} locale={locale} />;
}

export default async function AdminPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <h1 className="wc-h2">{t.admin.title}</h1>
      <Suspense fallback={<p className="wc-muted">{t.common.loading}</p>}>
        <Gate locale={locale} />
      </Suspense>
    </div>
  );
}
