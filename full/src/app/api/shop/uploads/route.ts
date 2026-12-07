import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { isStaff, myShopId } from "@/lib/store/access";
import { LOCAL, addCredits, freeCredits, getUpload, listUploads, newId, now, saveUpload, setStatus, shopState, uploadDir, type UploadRecord } from "@/lib/store/local";

const MAX = 15 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "34", "36", "38", "40", "42", "44", "46"];

const meta = z.object({
  shop: z.string().min(1).max(60),
  setName: z.string().trim().max(80).default(""),
  by: z.enum(["shop", "team"]).default("shop"),
  pieces: z
    .array(
      z.object({
        key: z.string().regex(/^[a-z0-9]{1,12}$/),
        sizes: z.record(z.string(), z.number().int().min(0).max(9999)),
        price: z.number().min(0).max(100000).default(0),
        material: z.string().trim().max(60).optional(),
        name: z.string().trim().max(80).optional(),
        kind: z.enum(["top", "outer", "bottom", "dress", "shoes"]).optional(),
        gender: z.enum(["m", "f"]).optional(),
      }),
    )
    .min(1)
    .max(8),
});


/** Who may act for this shop: our team (staff) or the shop's own account. */
async function allowed(shop: string) {
  if (await isStaff()) return true;
  return (await myShopId(shop)) === shop;
}

export async function GET(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const shop = new URL(request.url).searchParams.get("shop") ?? "";
  if (shop ? !(await allowed(shop)) : !(await isStaff())) return Response.json({ error: "forbidden" }, { status: 403 });
  return Response.json({ uploads: await listUploads(shop || undefined) });
}

/** "Dəst yüklə": one look's pieces in one go. Front photo required; back and close-up recommended. */
export async function POST(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "invalid" }, { status: 400 });
  const parsed = meta.safeParse(JSON.parse(String(form.get("meta") ?? "null")));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const m = parsed.data;
  const st = await shopState(m.shop);
  if (!st) return Response.json({ error: "shop" }, { status: 400 });
  if (!(await allowed(m.shop))) return Response.json({ error: "forbidden" }, { status: 403 });
  if (st.status !== "active") return Response.json({ error: st.status }, { status: 403 });
  // every garment needs a free credit (only the admin adds credits; nothing is charged here)
  if ((await freeCredits(m.shop)) < m.pieces.length) return Response.json({ error: "credits" }, { status: 402 });

  const set = newId("s");
  const made: string[] = [];
  for (const p of m.pieces) {
    const front = form.get(`front_${p.key}`);
    if (!(front instanceof File) || !TYPES[front.type] || front.size > MAX) return Response.json({ error: "front", piece: p.key }, { status: 400 });
    const id = newId("u");
    const dir = uploadDir(id);
    await fs.mkdir(dir, { recursive: true });
    const photos: UploadRecord["photos"] = { front: "" };
    for (const side of ["front", "back", "detail"] as const) {
      const f = form.get(`${side}_${p.key}`);
      if (!(f instanceof File) || !f.size) continue;
      if (!TYPES[f.type] || f.size > MAX) return Response.json({ error: side, piece: p.key }, { status: 400 });
      const name = `${side}.${TYPES[f.type]}`;
      await fs.writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
      photos[side] = name;
    }
    const sizes = Object.fromEntries(Object.entries(p.sizes).filter(([s]) => SIZES.includes(s)));
    const rec: UploadRecord = {
      id,
      shop: m.shop,
      set: `one-${id}`, // every garment is its own piece; sets are built later from garments on sale
      setName: p.name || m.setName,
      ...(p.name ? { name: p.name } : {}),
      ...(p.kind ? { kind: p.kind } : {}),
      ...(p.gender ? { gender: p.gender } : {}),
      price: p.price,
      sizes,
      material: p.material || undefined,
      photos,
      status: "checking",
      by: m.by,
      history: [{ status: "checking", time: now(), by: m.by }],
      created: now(),
    };
    await saveUpload(rec);
    made.push(id);
  }
  return Response.json({ ok: true, set, ids: made, free: await freeCredits(m.shop) });
}

const act = z.object({
  id: z.string().min(1).max(40),
  action: z.enum(["approve_lab", "shop_approve", "reject", "need_photo", "answer", "stock"]),
  note: z.string().trim().max(300).optional(),
  answers: z.record(z.string(), z.string().max(80)).optional(),
  sizes: z.record(z.string(), z.number().int().min(0).max(9999)).optional(),
});

/**
 * Status changes. A picture reaches the site only through: lab (our check) -> shop_review (shop approves) -> on_sale.
 * Nothing goes on sale automatically: approve_lab is a human step (Lab or admin), shop_approve only from shop_review.
 */
export async function PATCH(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const p = act.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  const r = await getUpload(p.data.id);
  if (!r) return Response.json({ error: "not_found" }, { status: 404 });
  const staff = await isStaff();
  const own = (await myShopId(r.shop)) === r.shop;
  if (!staff && !own) return Response.json({ error: "forbidden" }, { status: 403 });
  const { action, note } = p.data;

  if (action === "approve_lab") {
    if (!staff || r.status !== "lab" || !(r.result?.look || (r.set.startsWith("one-") && r.result?.cut))) return Response.json({ error: "state" }, { status: 409 });
    await setStatus(r, "shop_review", "admin", note);
  } else if (action === "shop_approve") {
    if (r.status !== "shop_review") return Response.json({ error: "state" }, { status: 409 });
    await setStatus(r, "on_sale", staff && !own ? "team" : "shop");
    await addCredits(r.shop, -1, "system", r.name ?? r.id);
  } else if (action === "reject" || action === "need_photo") {
    if (!note) return Response.json({ error: "reason" }, { status: 400 });
    await setStatus(r, action === "reject" ? "rejected" : "need_photo", staff ? "admin" : "shop", note);
  } else if (action === "answer") {
    r.info = { ...(r.info ?? {}), ...(p.data.answers ?? {}) };
    r.unsure = (r.unsure ?? []).filter((k) => !(p.data.answers ?? {})[k]);
    if (p.data.answers?.kind) r.kind = p.data.answers.kind as UploadRecord["kind"];
    if (p.data.answers?.gender) r.gender = p.data.answers.gender as UploadRecord["gender"];
    if (p.data.answers?.name) r.name = p.data.answers.name;
    await saveUpload(r);
  } else if (action === "stock") {
    r.sizes = { ...r.sizes, ...(p.data.sizes ?? {}) };
    await saveUpload(r);
  }
  return Response.json({ ok: true, upload: await getUpload(r.id) });
}
