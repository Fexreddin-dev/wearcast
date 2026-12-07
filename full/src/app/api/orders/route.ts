import { z } from "zod";
import { getCatalog, indexItems } from "@/lib/store/catalog";
import { LOCAL, addOrder, newId, now } from "@/lib/store/local";
import { bagSaving } from "@/lib/store/deals";

const body = z.object({
  shop: z.string().min(1).max(60),
  lines: z.array(z.object({ item: z.string().min(1).max(80), size: z.string().min(1).max(8), qty: z.number().int().min(1).max(9), look: z.string().max(80).optional() })).min(1).max(30),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(5).max(30).regex(/^[+0-9 ()-]+$/),
  note: z.string().trim().max(400).optional(),
});

/** The bag sends one order per shop. The site takes no payment: the shop contacts the buyer.
 *  Prices and names are re-read from the catalogue on the server, never trusted from the browser. */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const c = await getCatalog();
  const items = indexItems(c.items);
  const { shop, lines, name, phone, note } = parsed.data;
  if (!c.shops.some((s) => s.id === shop)) return Response.json({ error: "shop" }, { status: 400 });
  const out = [];
  for (const l of lines) {
    const it = items.get(l.item);
    if (!it || it.shop !== shop || !it.sizes.includes(l.size)) return Response.json({ error: "item", item: l.item }, { status: 409 });
    out.push({ item: it.id, name: it.name.az ?? it.name.en ?? it.id, size: l.size, price: it.price, qty: l.qty });
  }
  // set discount: recomputed here from the catalogue, never taken from the browser
  const deals = c.looks.filter((l) => l.setPrice && l.shop === shop).map((l) => ({ id: l.id, items: l.items, setPrice: l.setPrice! }));
  const discount = Math.round(bagSaving(lines, deals, (iid) => items.get(iid)?.price).reduce((s, x) => s + x.save, 0) * 100) / 100;
  const id = newId("o");
  await addOrder({ id, shop, lines: out, contact: { name, phone, note }, status: "new", created: now(), ...(discount > 0 ? { discount } : {}) });
  return Response.json({ ok: true, id });
}
