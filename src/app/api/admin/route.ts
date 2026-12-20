import { ACTIONS } from "@/lib/adminactions";
import { adminOrNull } from "@/lib/auth";
import { crossSite, forbidden, json, onAdminHost, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

/**
 * One endpoint for every admin action. It only answers on the admin host, only to a signed-in admin,
 * and only to same-site requests. The action name picks the handler in lib/adminactions.
 */
export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  if (!onAdminHost(req)) return json({ error: "Not found." }, 404);
  const admin = await adminOrNull();
  if (!admin) return unauthorized();
  if (!rateLimit(`admin:${admin.id}`, 300, 60_000)) return tooMany();
  const body = await readJson<Record<string, unknown>>(req);
  const handler = ACTIONS[str(body.action, 60)];
  if (!handler) return json({ ok: false, error: "Unknown action." }, 400);
  try {
    const result = await handler(body, { admin });
    return json(result, result.ok ? 200 : 400);
  } catch (e) {
    console.error("[admin action]", body.action, e);
    return json({ ok: false, error: "The action failed on the server. Check the server log for details." }, 500);
  }
}
