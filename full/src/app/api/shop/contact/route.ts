import { z } from "zod";
import { isStaff, myShopId } from "@/lib/store/access";
import { LOCAL, saveShop, shopState } from "@/lib/store/local";
import { safeUrl } from "@/lib/store/mode";

const f = z.string().trim().max(200).optional();
const body = z.object({ shop: z.string().min(1).max(60), address: f, map: f, instagram: f, tiktok: f, whatsapp: f, buyUrl: f });

/** The shop (or the admin) sets how visitors reach it: address, map, socials and its own online payment page. */
export async function POST(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const p = body.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  const b = p.data;
  if (!(await isStaff()) && (await myShopId(b.shop)) !== b.shop) return Response.json({ error: "forbidden" }, { status: 403 });
  const s = await shopState(b.shop);
  if (!s) return Response.json({ error: "not_found" }, { status: 404 });
  if ((b.buyUrl && !safeUrl(b.buyUrl)) || (b.map && !safeUrl(b.map))) return Response.json({ error: "url" }, { status: 400 });
  const clean = (v?: string) => (v ?? "").trim();
  await saveShop({ id: b.shop, status: s.status, credits: s.credits, address: clean(b.address), map: clean(b.map), instagram: clean(b.instagram), tiktok: clean(b.tiktok), whatsapp: clean(b.whatsapp), buyUrl: clean(b.buyUrl) });
  return Response.json({ ok: true });
}
