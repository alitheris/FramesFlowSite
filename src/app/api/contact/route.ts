import { run } from "@/lib/db";
import { discordPost } from "@/lib/discord";
import { clientIp, crossSite, forbidden, json, readJson, str, tooMany } from "@/lib/http";
import { isEmail, now, rateLimit, uid } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  if (!rateLimit(`contact:${clientIp(req)}`, 5, 15 * 60_000)) return tooMany();
  const b = await readJson<{ name?: string; email?: string; subject?: string; message?: string; website?: string }>(req);
  // Honeypot: real people never fill the hidden "website" field.
  if (str(b.website, 100)) return json({ ok: true });
  const email = str(b.email, 200).toLowerCase();
  const message = str(b.message, 4000);
  const errors: Record<string, string> = {};
  if (!isEmail(email)) errors.email = "Enter a valid email address so we can reply, for example name@example.com.";
  if (message.length < 10) errors.message = "Write at least a sentence so we know how to help.";
  if (Object.keys(errors).length) return json({ errors }, 400);
  const name = str(b.name, 120);
  const subject = str(b.subject, 160);
  await run("INSERT INTO contacts (id, name, email, subject, message, created_at) VALUES (?,?,?,?,?,?)", [uid("ct"), name || null, email, subject || null, message, now()]);
  void discordPost({ title: `Contact message${subject ? `: ${subject}` : ""}`, description: `From ${name || "unknown"} (${email})\n\n${message.slice(0, 1500)}`, color: 0x6b8cae });
  return json({ ok: true });
}
