import { SITE } from "@/lib/config";
import { onAdminHost } from "@/lib/http";

export const dynamic = "force-dynamic";

const TEXT = { "Content-Type": "text/plain; charset=utf-8" };

/**
 * Host aware robots.txt. The public site is open to search engines and AI crawlers, except the private
 * app pages. The admin site tells every crawler to stay out.
 */
export function GET(req: Request) {
  if (onAdminHost(req)) {
    return new Response("User-agent: *\nDisallow: /\n", { headers: { ...TEXT, "Cache-Control": "no-store" } });
  }
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /dashboard",
    "Disallow: /order",
    "Disallow: /checkout/",
    "Disallow: /login",
    "",
    `Sitemap: ${SITE.url}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { ...TEXT, "Cache-Control": "public, max-age=3600" } });
}
