import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://wearcast-az.netlify.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/*/admin", "/*/shop-panel", "/*/cart", "/*/studio"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
