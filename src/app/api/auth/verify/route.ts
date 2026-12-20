import { createSession, safeNext, verifyOtp } from "@/lib/auth";
import { clientIp, crossSite, forbidden, json, onAdminHost, readJson, str, tooMany } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  if (!rateLimit(`verify:ip:${clientIp(req)}`, 30, 15 * 60_000)) return tooMany();
  const b = await readJson<{ email?: string; code?: string; next?: string }>(req);
  const r = await verifyOtp(str(b.email, 200), str(b.code, 20));
  if (!r.ok) return json({ error: r.error }, 400);
  const admin = onAdminHost(req);
  if (admin && r.user.role !== "admin") return json({ error: "This account does not have admin access." }, 403);
  await createSession(r.user.id);
  const next = admin ? safeNext(b.next || "/") : safeNext(b.next);
  return json({ ok: true, next: admin && next === "/dashboard" ? "/" : next });
}
