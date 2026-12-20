import { json } from "@/lib/http";
import { runPurge } from "@/lib/orders";
import { safeEqual } from "@/lib/util";

export const dynamic = "force-dynamic";

async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return json({ error: "Cron is not configured." }, 503);
  const given = req.headers.get("x-cron-secret") || (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!given || !safeEqual(given, secret)) return json({ error: "Not allowed." }, 401);
  return json({ ok: true, ...(await runPurge()) });
}

export const GET = handle;
export const POST = handle;
