import { getUser } from "@/lib/auth";
import { submitRun } from "@/lib/gamesrv";
import { crossSite, forbidden, json, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`gfinish:${u.id}`, 60, 10 * 60_000)) return tooMany();
  const b = await readJson<{ runId?: string; jumps?: unknown; ticks?: unknown; final?: boolean }>(req);
  const r = await submitRun(u.id, str(b.runId, 40), b.jumps, b.ticks, b.final !== false);
  if (!r.ok) return json({ error: r.error }, 400);
  return json(r);
}
