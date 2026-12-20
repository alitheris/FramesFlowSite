import { getUser } from "@/lib/auth";
import { run, get } from "@/lib/db";
import { discordPost } from "@/lib/discord";
import { crossSite, forbidden, json, readJson, str, tooMany, unauthorized } from "@/lib/http";
import type { Purchase } from "@/lib/payments";
import { PLAN_BY_ID, usd } from "@/lib/plans";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

/** Manual payment mode: the customer says they paid. An admin confirms it in the console, which adds the credits. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`paid:${u.id}`, 10, 10 * 60_000)) return tooMany();
  const { id } = await ctx.params;
  const p = await get<Purchase>("SELECT * FROM purchases WHERE id = ? AND user_id = ?", [id, u.id]);
  if (!p) return json({ error: "Purchase not found." }, 404);
  if (p.status !== "pending") return json({ error: "This purchase is not waiting for payment." }, 400);
  const b = await readJson<{ note?: string }>(req);
  const note = str(b.note, 500);
  await run("UPDATE purchases SET payer_note = ? WHERE id = ?", [note || "Customer marked as paid", p.id]);
  void discordPost({
    title: `Customer says they paid: ${PLAN_BY_ID[p.plan_id].name}`,
    description: `${u.email} reports payment of ${usd(p.amount_cents / 100, 2)} for ${p.credits} credits. Check your payment account, then approve it in the admin console.${note ? `\nNote: ${note}` : ""}`,
    color: 0xf2b84b,
  });
  return json({ ok: true });
}
