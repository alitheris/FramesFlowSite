import { getUser } from "@/lib/auth";
import { createPurchase } from "@/lib/payments";
import { PLAN_BY_ID, type PlanId } from "@/lib/plans";
import { crossSite, forbidden, json, num, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`checkout:${u.id}`, 12, 10 * 60_000)) return tooMany();
  const b = await readJson<{ planId?: string; ultraCredits?: number; coupon?: string }>(req);
  const planId = str(b.planId, 30) as PlanId;
  if (!PLAN_BY_ID[planId]) return json({ error: "Choose a plan first." }, 400);
  const r = await createPurchase(u, planId, planId === "ultra" ? num(b.ultraCredits) : undefined, str(b.coupon, 40) || undefined);
  if (!r.ok) return json({ error: r.error }, 400);
  return json({ ok: true, redirect: r.redirect });
}
