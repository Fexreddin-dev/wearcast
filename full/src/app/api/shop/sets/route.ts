import { z } from "zod";
import { isStaff, myShopId } from "@/lib/store/access";
import { LOCAL, listUploads, newId, now, saveSet, shopState } from "@/lib/store/local";

const body = z.object({
  shop: z.string().min(1).max(60),
  name: z.string().trim().max(80).default(""),
  items: z.array(z.string().min(1).max(40)).min(2).max(6),
  setPrice: z.number().min(0).max(100000).optional(),
  avatar: z.string().max(40).optional(),
});

/** A set is built from the shop's own garments that are already on sale. Its model picture is then made by the
 *  worker and checked by us before it reaches the site. An optional set price must be below the sum. */
export async function POST(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const p = body.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  const b = p.data;
  if (!(await isStaff()) && (await myShopId(b.shop)) !== b.shop) return Response.json({ error: "forbidden" }, { status: 403 });
  const st = await shopState(b.shop);
  if (!st) return Response.json({ error: "shop" }, { status: 400 });
  if (st.status !== "active") return Response.json({ error: st.status }, { status: 403 });
  const ups = (await listUploads(b.shop)).filter((u) => u.status === "on_sale" && u.set.startsWith("one-"));
  const pick = b.items.map((id) => ups.find((u) => u.id === id));
  if (pick.some((u) => !u)) return Response.json({ error: "items" }, { status: 400 });
  const genders = new Set(pick.map((u) => u!.gender).filter(Boolean));
  if (genders.size > 1) return Response.json({ error: "gender" }, { status: 400 }); // men's and women's never mix
  const sum = pick.reduce((s, u) => s + u!.price, 0);
  if (b.setPrice !== undefined && b.setPrice >= sum) return Response.json({ error: "price" }, { status: 400 });
  const av = b.avatar ? (st.avatars ?? []).find((a) => a.id === b.avatar && a.who !== "k") : undefined;
  if (b.avatar && !av) return Response.json({ error: "avatar" }, { status: 400 });
  const id = newId("ss");
  await saveSet({ id, shop: b.shop, name: b.name, items: b.items, ...(b.setPrice ? { setPrice: b.setPrice } : {}), ...(av ? { avatar: av.id } : {}), status: "making", created: now() });
  return Response.json({ ok: true, id });
}
