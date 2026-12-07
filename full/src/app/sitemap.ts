import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { DOCS } from "@/i18n/legal";
import { demoCatalog, shownDemoLooks } from "@/lib/store/catalog";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://wearcast-az.netlify.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const c = demoCatalog();
  const paths = ["", "/looks", "/shops", "/wardrobe", "/stylist", "/for-shops", ...DOCS.map((d) => `/legal/${d}`), ...shownDemoLooks().map((l) => `/looks/${l.id}`), ...c.shops.map((s) => `/shops/${s.id}`)];
  return locales.flatMap((l) => paths.map((p) => ({ url: `${SITE}/${l}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })));
}
