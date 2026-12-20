import { getUser } from "@/lib/auth";
import { startRun } from "@/lib/gamesrv";
import { crossSite, forbidden, json, tooMany, unauthorized } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`gstart:${u.id}`, 40, 10 * 60_000)) return tooMany();
  return json(await startRun(u.id));
}
