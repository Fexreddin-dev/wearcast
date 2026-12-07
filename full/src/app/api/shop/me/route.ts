import { isStaff, myShopId } from "@/lib/store/access";
import { LOCAL, freeCredits, listSets, shopState } from "@/lib/store/local";

/** The shop's own state: approval, credits, its avatars and sets. */
export async function GET(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const shop = new URL(request.url).searchParams.get("shop") ?? "";
  if (!(await isStaff()) && (await myShopId(shop)) !== shop) return Response.json({ error: "forbidden" }, { status: 403 });
  const s = await shopState(shop);
  if (!s) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ status: s.status, credits: s.credits, free: await freeCredits(shop), log: s.creditLog ?? [], avatars: s.avatars ?? [], sets: await listSets(shop) });
}
