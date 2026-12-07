import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

import { notFound } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import SignedInGate from "@/components/SignedInGate";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export default async function SignupPage({ params }: PageProps<"/[locale]/signup">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <>
      <SignedInGate locale={locale} />
      <AuthForm mode="signup" locale={locale} dict={getDictionary(locale)} />
    </>
  );
}
