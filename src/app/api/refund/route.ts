import { getUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { discordPost } from "@/lib/discord";
import { clientIp, crossSite, forbidden, json, readJson, str, tooMany } from "@/lib/http";
import { isEmail, now, rateLimit, uid } from "@/lib/util";

export const dynamic = "force-dynamic";

const REASONS = ["unused", "late", "quality", "duplicate", "other"] as const;

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  if (!rateLimit(`refund:${clientIp(req)}`, 5, 60 * 60_000)) return tooMany();
  const b = await readJson<{ email?: string; reason?: string; order?: string; details?: string; website?: string }>(req);
  if (str(b.website, 100)) return json({ ok: true });
  const user = await getUser();
  const email = (str(b.email, 200) || user?.email || "").toLowerCase();
  const reason = str(b.reason, 20);
  const details = str(b.details, 4000);
  const errors: Record<string, string> = {};
  if (!isEmail(email)) errors.email = "Enter the email address on your account so we can find your order.";
  if (!(REASONS as readonly string[]).includes(reason)) errors.reason = "Choose the reason that fits best.";
  if (details.length < 10) errors.details = "Tell us what happened in at least a sentence. Include the order code if you have it.";
  if (Object.keys(errors).length) return json({ errors }, 400);
  const order = str(b.order, 40).toUpperCase() || null;
  const label: Record<string, string> = { unused: "Unused credits", late: "Missed delivery window", quality: "Problem with the video", duplicate: "Duplicate purchase", other: "Other" };
  await run("INSERT INTO refunds (id, user_id, email, order_code, reason, details, created_at) VALUES (?,?,?,?,?,?,?)", [uid("rf"), user?.id ?? null, email, order, label[reason], details, now()]);
  void discordPost({ title: `Refund request: ${label[reason]}`, description: `Email: ${email}${order ? `\nOrder: ${order}` : ""}\n\n${details.slice(0, 1500)}`, color: 0xd9822b });
  return json({ ok: true });
}
