import { promises as fs } from "node:fs";
import path from "node:path";
import { isStaff, myShopId } from "@/lib/store/access";
import { AV_DIR, LOCAL, addAvatar, newId, now, safe, shopState } from "@/lib/store/local";

const MAX = 15 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** The shop adds its own model: a full-length photo, a name, woman / man / child. Stays on this computer. */
export async function POST(request: Request) {
  if (!LOCAL) return Response.json({ error: "not_live" }, { status: 503 });
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "invalid" }, { status: 400 });
  const shop = String(form.get("shop") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const who = String(form.get("who") ?? "");
  const photo = form.get("photo");
  if (!["f", "m", "k"].includes(who) || !(photo instanceof File) || !TYPES[photo.type] || photo.size > MAX) return Response.json({ error: "invalid" }, { status: 400 });
  if (!(await isStaff()) && (await myShopId(shop)) !== shop) return Response.json({ error: "forbidden" }, { status: 403 });
  const st = await shopState(shop);
  if (!st) return Response.json({ error: "shop" }, { status: 400 });
  if (st.status !== "active") return Response.json({ error: st.status }, { status: 403 });
  if ((st.avatars ?? []).length >= 12) return Response.json({ error: "limit" }, { status: 400 });
  const id = newId("av");
  const file = `${id}.${TYPES[photo.type]}`;
  const dir = path.join(AV_DIR, safe(shop));
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, file), Buffer.from(await photo.arrayBuffer()));
  await addAvatar(shop, { id, name: name || id, who: who as "f" | "m" | "k", photo: file, created: now() });
  return Response.json({ ok: true, id });
}
