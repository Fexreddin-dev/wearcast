import { z } from "zod";
import { isStaff, myShopId } from "@/lib/store/access";
import { LOCAL, listCodes, redeemCode, shopState, shopStats } from "@/lib/store/local";

async function allowed(shop: string) {
  return (await isStaff()) || (await myShopId(shop)) === shop;
}

/** The shop's codes (newest first) and its 30-day numbers. */
export async function GET(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const shop = new URL(request.url).searchParams.get("shop") ?? "";
  if (!(await allowed(shop))) return Response.json({ error: "forbidden" }, { status: 403 });
  const s = await shopState(shop);
  const contact = s ? { address: s.address ?? "", map: s.map ?? "", instagram: s.instagram ?? "", tiktok: s.tiktok ?? "", whatsapp: s.whatsapp ?? "", buyUrl: s.buyUrl ?? "", discount: s.discount ?? 0 } : null;
  return Response.json({ codes: (await listCodes(shop)).slice(0, 40), stats: await shopStats(shop), contact });
}

const body = z.object({ shop: z.string().min(1).max(60), code: z.string().trim().min(4).max(12), mark: z.boolean().default(false) });

/** Check a code at the till; with mark=true it is used up. */
export async function POST(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const p = body.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  if (!(await allowed(p.data.shop))) return Response.json({ error: "forbidden" }, { status: 403 });
  return Response.json({ result: await redeemCode(p.data.shop, p.data.code, p.data.mark) });
}
