import { z } from "zod";
import { isStaff } from "@/lib/store/access";
import { demoCatalog } from "@/lib/store/catalog";
import { LOCAL, addCredits, listOrders, listSets, listShops, listUploads, newId, saveOrders, saveSet, saveShop, shopState } from "@/lib/store/local";

async function guard() {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  if (!(await isStaff())) return Response.json({ error: "forbidden" }, { status: 403 });
  return null;
}

export async function GET() {
  const g = await guard();
  if (g) return g;
  const [local, uploads, orders, sets] = await Promise.all([listShops(), listUploads(), listOrders(), listSets()]);
  const ids = [...demoCatalog().shops.map((s) => s.id), ...local.filter((s) => !demoCatalog().shops.some((d) => d.id === s.id)).map((s) => s.id)];
  const shops = (await Promise.all(ids.map((id) => shopState(id)))).filter(Boolean);
  return Response.json({ shops, uploads, orders, sets });
}

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("shop_new"), name: z.string().trim().min(2).max(60), city: z.string().trim().min(2).max(40) }),
  z.object({ action: z.literal("shop_set"), id: z.string().min(1).max(60), status: z.enum(["pending", "active", "paused"]).optional(), discount: z.number().int().min(0).max(70).optional() }),
  z.object({ action: z.literal("credits"), id: z.string().min(1).max(60), n: z.number().int().min(-500).max(500), note: z.string().trim().max(120).optional() }),
  z.object({ action: z.literal("set"), id: z.string().min(1).max(40), status: z.enum(["on_sale", "rejected"]), note: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("order"), id: z.string().min(1).max(40), status: z.enum(["new", "seen", "done"]) }),
]);

export async function POST(request: Request) {
  const g = await guard();
  if (g) return g;
  const p = body.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  const b = p.data;
  if (b.action === "shop_new") {
    const id = newId("shop-");
    await saveShop({ id, name: b.name, city: b.city, about: { az: "", en: "", tr: "" }, delivery: { az: "", en: "", tr: "" }, status: "pending", discount: 0, credits: 0 });
    return Response.json({ ok: true, id });
  }
  if (b.action === "shop_set") {
    const s = await shopState(b.id);
    if (!s) return Response.json({ error: "not_found" }, { status: 404 });
    await saveShop({ id: b.id, credits: s.credits, status: b.status ?? s.status, ...(b.discount !== undefined ? { discount: b.discount } : {}) });
    return Response.json({ ok: true });
  }
  if (b.action === "credits") {
    if (!(await shopState(b.id))) return Response.json({ error: "not_found" }, { status: 404 });
    await addCredits(b.id, b.n, "admin", b.note);
    return Response.json({ ok: true });
  }
  if (b.action === "set") {
    const s = (await listSets()).find((x) => x.id === b.id);
    if (!s) return Response.json({ error: "not_found" }, { status: 404 });
    if (b.status === "on_sale" && (s.status !== "lab" || !s.result?.look)) return Response.json({ error: "state" }, { status: 409 });
    await saveSet({ ...s, status: b.status, ...(b.note ? { reason: b.note } : {}) });
    return Response.json({ ok: true });
  }
  const all = await listOrders();
  const o = all.find((x) => x.id === b.id);
  if (!o) return Response.json({ error: "not_found" }, { status: 404 });
  o.status = b.status;
  await saveOrders(all);
  return Response.json({ ok: true });
}
