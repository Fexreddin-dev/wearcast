import { z } from "zod";
import { LOCAL, addStat } from "@/lib/store/local";

const body = z.object({ k: z.enum(["view", "save"]), shop: z.string().min(1).max(60), look: z.string().max(60).optional() });

/** Anonymous counters for the shop's statistics (a page view, a saved look). No visitor data is stored. */
export async function POST(request: Request) {
  if (!LOCAL) return new Response(null, { status: 204 });
  const p = body.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  await addStat(p.data.k, p.data.shop, p.data.look);
  return new Response(null, { status: 204 });
}
