import { getUser } from "@/lib/auth";
import { handleUserMessage, seedWelcome } from "@/lib/bot";
import { chatState } from "@/lib/chatstate";
import { crossSite, forbidden, json, readJson, str, tooMany, unauthorized } from "@/lib/http";
import { rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await getUser();
  if (!u) return unauthorized();
  await seedWelcome(u.id);
  return json(await chatState(u));
}

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  const u = await getUser();
  if (!u) return unauthorized();
  if (!rateLimit(`chat:${u.id}`, 30, 60_000)) return tooMany();
  const b = await readJson<{ text?: string }>(req);
  const text = str(b.text, 500);
  if (!text) return json({ error: "Type a message first." }, 400);
  await handleUserMessage(u, text);
  return json(await chatState(u));
}
