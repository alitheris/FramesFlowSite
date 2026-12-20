import { clientIp, crossSite, onAdminHost } from "@/lib/http";
import { rateLimit } from "@/lib/util";
import { recordVisit } from "@/lib/visits";

export const dynamic = "force-dynamic";

const done = () => new Response(null, { status: 204 });

/** Counts one page view for the visitor numbers in the admin console. Stores no IP address and sets no cookie. */
export async function POST(req: Request) {
  if (onAdminHost(req) || crossSite(req)) return done();
  const ip = clientIp(req);
  if (!rateLimit(`visit:${ip}`, 240, 60_000)) return done();
  await recordVisit(ip, req.headers.get("user-agent") || "").catch((e) => console.error("[visit]", e));
  return done();
}
