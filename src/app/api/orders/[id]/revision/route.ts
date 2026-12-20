import { getUser } from "@/lib/auth";
import { crossSite, forbidden, json, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { requestRevision } from "@/lib/orders";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`rev:${u.id}`, 10, 10 * 60_000)) return tooMany();
  const { id } = await ctx.params;
  const b = await readJson<{ note?: string; links?: string }>(req);
  const r = await requestRevision(u, id, str(b.note, 3000), str(b.links, 1500));
  if (!r.ok) return json({ error: r.error }, 400);
  return json({ ok: true });
}
