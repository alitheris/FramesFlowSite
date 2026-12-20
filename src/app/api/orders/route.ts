import { getUser } from "@/lib/auth";
import { chatState } from "@/lib/chatstate";
import { crossSite, forbidden, json, num, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { createOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`order:${u.id}`, 10, 10 * 60_000)) return tooMany();
  const b = await readJson<{
    title?: string;
    minutes?: number;
    scriptUrl?: string;
    voiceUrl?: string;
    voiceMissing?: boolean;
    refUrl?: string;
    notes?: string;
    mix?: { clips?: number; stock?: number; anim2d?: number; anim3d?: number };
  }>(req);
  const r = await createOrder(u, {
    title: str(b.title, 160),
    minutes: num(b.minutes),
    scriptUrl: str(b.scriptUrl, 800),
    voiceUrl: str(b.voiceUrl, 800),
    voiceMissing: b.voiceMissing === true,
    refUrl: str(b.refUrl, 800),
    notes: str(b.notes, 3000),
    mix: { clips: num(b.mix?.clips), stock: num(b.mix?.stock), anim2d: num(b.mix?.anim2d), anim3d: num(b.mix?.anim3d) },
  });
  if (!r.ok) return json({ errors: r.errors }, 400);
  return json({ ok: true, order: { id: r.order.id, code: r.order.code, dueAt: r.order.due_at }, state: await chatState(u) });
}
