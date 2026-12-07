/**
 * Showcase mode switch (DAVAM-BURADAN §2, 5 Dec 2026). The bag and orders stay in the code but are off:
 * visitors save looks and get a WearCast code for a discount in the shop. Turn the bag back on with
 * NEXT_PUBLIC_WEARCAST_CART=1 (read at build time, so the client and the server agree).
 */
export const CART_ON = process.env.NEXT_PUBLIC_WEARCAST_CART === "1";

/** A link a shop typed: only http(s) is kept, anything else is dropped. */
export function safeUrl(u?: string | null): string | null {
  if (!u) return null;
  try {
    const x = new URL(u.trim());
    return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null;
  } catch {
    return null;
  }
}

/** Instagram / TikTok handle or full link -> link. WhatsApp number -> wa.me link. */
export function socialUrl(kind: "instagram" | "tiktok" | "whatsapp", v?: string | null): string | null {
  if (!v) return null;
  const s = v.trim();
  if (/^https?:\/\//i.test(s)) return safeUrl(s);
  if (kind === "whatsapp") {
    const d = s.replace(/\D/g, "");
    return d.length >= 7 ? `https://wa.me/${d}` : null;
  }
  const h = s.replace(/^@/, "").replace(/[^a-zA-Z0-9._]/g, "");
  if (!h) return null;
  return kind === "instagram" ? `https://www.instagram.com/${h}/` : `https://www.tiktok.com/@${h}`;
}

export const mapUrl = (address?: string, map?: string) =>
  safeUrl(map) ?? (address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null);

/** What a page passes to the client about the shop of a look (only what the visitor may see). */
export interface ShopInfo { id: string; name: string; discount?: number; address?: string; map?: string; instagram?: string; tiktok?: string; whatsapp?: string; buyUrl?: string; demo?: boolean }
export const shopInfo = (s: ShopInfo): ShopInfo => ({
  id: s.id, name: s.name, discount: s.discount, address: s.address, map: s.map, instagram: s.instagram, tiktok: s.tiktok, whatsapp: s.whatsapp, buyUrl: s.buyUrl, demo: s.demo,
});
