import { get } from "@/lib/db";
import { json, onAdminHost, requestHost } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Open /api/health on each host after a deploy. It reports the hostname the server saw and whether the
 * database answers. If admin.<your domain> shows "admin": false, set ADMIN_HOSTS to that hostname.
 * It exposes no settings, keys or user data.
 */
export async function GET(req: Request) {
  let db = false;
  try {
    db = (await get<{ ok: number }>("SELECT 1 AS ok"))?.ok === 1;
  } catch {}
  return json({ ok: db, host: requestHost(req), admin: onAdminHost(req), database: db ? "ok" : "unreachable" }, db ? 200 : 503);
}
