import "server-only";
import { currentUser, isUnlimitedUser } from "@/lib/admin";
import { LOCAL } from "./local";

/** Local-only switches (never set on the live site): WEARCAST_LOCAL_ADMIN=1 opens admin on this computer without a
 *  login; WEARCAST_LOCAL_SHOP=<shop id> (or "*") opens that shop's panel. Without them local mode is like live:
 *  only the owner (ADMIN_EMAIL) or someone they shared access with sees admin. */
const localAdmin = () => LOCAL && process.env.WEARCAST_LOCAL_ADMIN === "1";

async function owner() {
  try {
    return isUnlimitedUser(await currentUser());
  } catch {
    return false;
  }
}

export async function isStaff() {
  if (localAdmin()) return true;
  return owner();
}

/** The shop a signed-in user may manage: app_metadata.shop_id, set by the admin when the shop account is opened. */
export async function myShopId(requested?: string | null): Promise<string | null> {
  if (LOCAL) {
    const s = process.env.WEARCAST_LOCAL_SHOP;
    if (s === "*") return requested || null;
    if (s) return s;
  }
  const u = await currentUser().catch(() => null);
  const id = (u?.app_metadata as { shop_id?: string } | undefined)?.shop_id;
  return id ?? null;
}

export async function headerUser() {
  try {
    const u = await currentUser();
    return { signedIn: !!u, staff: localAdmin() || isUnlimitedUser(u) };
  } catch {
    return { signedIn: false, staff: localAdmin() };
  }
}
