import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getStore } from "@/i18n/store";
import { preload } from "react-dom";
import WardrobeView from "@/components/store/WardrobeView";
import { sceneSet } from "@/lib/store/img";

const WD: Record<string, string> = {
  az: "Öz paltarlarını şəkli ilə əlavə et, onlardan dəst qur və hava ilə uyğun olanı seç. Hamısı yalnız sənin cihazında qalır.",
  en: "Add your own clothes with a photo, build looks from them and pick the one that suits the weather. Everything stays on your device.",
  tr: "Kendi kıyafetlerini fotoğrafıyla ekle, onlardan kombin kur ve havaya uygun olanı seç. Hepsi yalnızca cihazında kalır.",
};

export async function generateMetadata({ params }: PageProps<"/[locale]/wardrobe">): Promise<Metadata> {
  const { locale } = await params;
  const t = getStore(isLocale(locale) ? locale : "en");
  return { title: t.wardrobe.title, description: WD[locale] ?? t.home.wardrobeS, alternates: { canonical: `/${locale}/wardrobe` } };
}

/** My wardrobe: own clothes and looks (kept on this device), weather advice, looks made from the clothes. */
export default async function WardrobePage({ params }: PageProps<"/[locale]/wardrobe">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getStore(locale);
  // the first demo set's photo is the largest thing on a first visit: ask for it before the page's script runs
  const first = "/assets/demo/scenes/f2-02.webp";
  preload(first, { as: "image", fetchPriority: "high", imageSrcSet: sceneSet(first).srcSet, imageSizes: "(max-width: 767px) 31vw, 25vw" });
  return (
    <div className="wc-wrap grid gap-8 py-10">
      <div className="grid gap-2">
        <h1 className="wc-h2">{t.wardrobe.title}</h1>
      </div>
      <WardrobeView t={t} locale={locale} />
    </div>
  );
}
