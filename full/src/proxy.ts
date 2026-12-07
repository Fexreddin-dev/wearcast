import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { defaultLocale, isLocale } from "@/i18n/config";

// the first level of pages under /[locale] (keep in step with src/app/[locale])
const SECTIONS = new Set(["admin", "avatar", "cart", "for-shops", "legal", "login", "looks", "outfits", "saved", "shop-panel", "shops", "signup", "studio", "stylist", "wardrobe", "lost"]);

function pickLocale(request: NextRequest) {
  const header = request.headers.get("accept-language") ?? "";
  for (const part of header.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return defaultLocale;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  // Locale redirect: / -> /en, /wardrobe -> /en/wardrobe
  if (!isLocale(first) && !pathname.startsWith("/auth") && !pathname.startsWith("/api")) {
    const url = request.nextUrl.clone();
    url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  // 7 Dec: an address with no page answers 404 with the branded page as real server HTML (Next docs: check in the proxy,
  // rewrite to a not-found route). Deeper misses inside a known section still use notFound().
  const second = pathname.split("/")[2] ?? "";
  if (isLocale(first) && second && !SECTIONS.has(second)) {
    // a rewrite keeps status 200 here, so the page is fetched and handed on with 404 (only ever for unknown addresses)
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/lost`;
    url.search = "";
    try {
      const r = await fetch(url, { headers: { "accept-language": request.headers.get("accept-language") ?? "", accept: "text/html" } });
      return new NextResponse(r.body, { status: 404, headers: { "content-type": r.headers.get("content-type") ?? "text/html; charset=utf-8", "cache-control": "no-store" } });
    } catch {
      return NextResponse.rewrite(url, { status: 404 });
    }
  }

  // Keep the Supabase session fresh. getClaims checks the token locally against the project's public
  // key (ES256) and only calls Supabase when the token must be refreshed: one network trip less per page.
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|assets/|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|mp4|webm)$).*)"],
};
