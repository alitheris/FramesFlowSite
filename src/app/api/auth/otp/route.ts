import { requestOtp } from "@/lib/auth";
import { clientIp, crossSite, forbidden, json, onAdminHost, readJson, str, tooMany } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const ip = clientIp(req);
  if (!rateLimit(`otp:ip:${ip}`, 12, 15 * 60_000)) return tooMany();
  const b = await readJson<{ email?: string }>(req);
  const email = str(b.email, 200);
  if (email && !rateLimit(`otp:email:${email.toLowerCase()}`, 6, 15 * 60_000)) return tooMany();
  const r = await requestOtp(email, ip, onAdminHost(req));
  if (!r.ok) return json({ error: r.error }, 400);
  return json({ ok: true, devCode: r.devCode });
}
