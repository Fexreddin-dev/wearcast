import { z } from "zod";
import { LOCAL, addStat, issueCode, shopState } from "@/lib/store/local";

const body = z.object({ shop: z.string().min(1).max(60), looks: z.array(z.string().max(60)).max(20).optional() });

/** A visitor asks for a WearCast discount code for one shop. Codes are kept so the shop can check them at the till. */
export async function POST(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const p = body.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  const s = await shopState(p.data.shop);
  if (!s || s.status !== "active") return Response.json({ error: "shop" }, { status: 404 });
  const rec = await issueCode(p.data.shop, p.data.looks);
  await addStat("code", p.data.shop);
  return Response.json({ code: rec.code });
}
