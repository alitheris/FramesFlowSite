import { getUser } from "@/lib/auth";
import { redeemSample } from "@/lib/coupons";
import { balance } from "@/lib/credits";
import { crossSite, forbidden, json, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`redeem:${u.id}`, 10, 10 * 60_000)) return tooMany();
  const b = await readJson<{ code?: string }>(req);
  const r = await redeemSample(str(b.code, 40), u.id);
  if (!r.ok) return json({ error: r.error }, 400);
  return json({ ok: true, message: r.message, credits: await balance(u.id) });
}
