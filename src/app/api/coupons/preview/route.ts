import { previewCoupon } from "@/lib/coupons";
import { clientIp, json, str, tooMany } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!rateLimit(`coupon:${clientIp(req)}`, 20, 60_000)) return tooMany();
  const code = str(new URL(req.url).searchParams.get("code"), 40);
  if (!code) return json({ error: "Enter a code first." }, 400);
  const r = await previewCoupon(code);
  if (!r.ok) return json({ error: r.error }, 404);
  return json({ coupon: r.coupon });
}
