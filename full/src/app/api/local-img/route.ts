import { promises as fs } from "node:fs";
import path from "node:path";
import { isStaff, myShopId } from "@/lib/store/access";
import { AV_DIR, LOCAL, getUpload, listSets, safe, setDir, uploadDir } from "@/lib/store/local";

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/**
 * Serves local-mode pictures from full/.local-data (this computer only). Finished pictures of a garment that is
 * on sale are public; the shop's raw photos and unfinished results only to our team or that shop.
 */
export async function GET(request: Request) {
  if (!LOCAL) return new Response("Not found", { status: 404 });
  const q = new URL(request.url).searchParams;
  const sid = q.get("set"), av = q.get("av"), f = q.get("f") ?? "";
  if ((sid || av) && /^[a-z0-9_-]+\.(png|jpe?g|webp)$/i.test(f)) {
    // set pictures: public once on sale; shop avatar photos: only that shop or our team
    let file = "", open = false, shop = "";
    if (sid) {
      const s = (await listSets()).find((x) => x.id === sid);
      if (!s) return new Response("Not found", { status: 404 });
      file = path.join(setDir(s.id), f); open = s.status === "on_sale"; shop = s.shop;
    } else {
      const [sh] = av!.split("/");
      file = path.join(AV_DIR, safe(sh), f); shop = sh;
    }
    if (!open && !(await isStaff()) && (await myShopId(shop)) !== shop) return new Response("Forbidden", { status: 403 });
    try {
      const buf = await fs.readFile(file);
      const ext = f.split(".").pop()!.toLowerCase();
      return new Response(new Uint8Array(buf), { headers: { "content-type": MIME[ext] ?? "application/octet-stream", "cache-control": open ? "public, max-age=3600" : "private, no-store" } });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }
  const p = q.get("p") ?? "";
  const [id, file] = p.split("/");
  if (!id || !file || !/^[a-z0-9_-]+\.(png|jpe?g|webp)$/i.test(file)) return new Response("Bad request", { status: 400 });
  const r = await getUpload(id);
  if (!r) return new Response("Not found", { status: 404 });
  const finished = /^(look|cut|scene)/.test(file);
  const open = finished && r.status === "on_sale";
  if (!open && !(await isStaff()) && (await myShopId(r.shop)) !== r.shop) return new Response("Forbidden", { status: 403 });
  try {
    const buf = await fs.readFile(path.join(uploadDir(safe(id)), file));
    const ext = file.split(".").pop()!.toLowerCase();
    return new Response(new Uint8Array(buf), { headers: { "content-type": MIME[ext] ?? "application/octet-stream", "cache-control": open ? "public, max-age=3600" : "private, no-store" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
