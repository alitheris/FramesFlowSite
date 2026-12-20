import { NextResponse, type NextRequest } from "next/server";

/**
 * One deployment serves two sites. This file is named middleware.ts, not proxy.ts: the Cloudflare adapter
 * (OpenNext) supports the middleware file fully and the proxy file only experimentally.
 *
 *  - framesflow.online        the public site and the customer app
 *  - admin.framesflow.online  the admin console (pages live in src/app/admin)
 * On the admin host every page request is rewritten to /admin/<path>. Shared /api routes and
 * static files pass through untouched. On the public host /admin is not reachable.
 */
function isAdminHost(host: string): boolean {
  const h = host.toLowerCase().split(":")[0];
  if (h.startsWith("admin.")) return true;
  return (process.env.ADMIN_HOSTS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(h);
}

const PASS = /^\/(api|_next|favicon\.svg|apple-touch-icon\.png|icon-\d+\.png|brand|video)(\/|$|\.)/;

export function middleware(req: NextRequest) {
  // Same lookup order as hostFromHeaders in lib/config.ts: the forwarded host, then Host, then the URL.
  const host = (req.headers.get("x-forwarded-host") || "").split(",")[0].trim() || req.headers.get("host") || req.nextUrl.host;
  const { pathname } = req.nextUrl;
  const admin = isAdminHost(host);

  if (admin) {
    if (PASS.test(pathname)) return NextResponse.next();
    if (pathname === "/robots.txt") return NextResponse.next();
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const url = req.nextUrl.clone();
      url.pathname = pathname.replace(/^\/admin/, "") || "/";
      return NextResponse.redirect(url);
    }
    const url = req.nextUrl.clone();
    url.pathname = `/admin${pathname === "/" ? "" : pathname}`;
    const res = NextResponse.rewrite(url);
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/not-found-admin";
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
