import "server-only";
import { getSetting } from "./db";

const HOOK_RE = /^https:\/\/(?:ptb\.|canary\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/;

export function validWebhook(url: string): boolean {
  return HOOK_RE.test(url);
}

async function hookUrl(): Promise<string | null> {
  const fromDb = (await getSetting("discord_webhook_url")).trim();
  const url = fromDb || (process.env.DISCORD_WEBHOOK_URL || "").trim();
  return url && validWebhook(url) ? url : null;
}

const trunc = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export interface DiscordField {
  name: string;
  value: string;
  inline?: boolean;
}

export async function discordPost(opts: {
  title: string;
  description?: string;
  fields?: DiscordField[];
  color?: number;
  file?: { name: string; content: string };
}): Promise<string | null> {
  const url = await hookUrl();
  if (!url) return null;
  const embed = {
    title: trunc(opts.title, 250),
    description: opts.description ? trunc(opts.description, 3900) : undefined,
    color: opts.color ?? 0xd0f966,
    fields: (opts.fields ?? []).slice(0, 20).map((f) => ({ name: trunc(f.name, 250), value: trunc(f.value || "none", 1000), inline: !!f.inline })),
    timestamp: new Date().toISOString(),
    footer: { text: "FramesFlow" },
  };
  const payload = { username: "FramesFlow", embeds: [embed] };
  try {
    let res: Response;
    if (opts.file) {
      const fd = new FormData();
      fd.append("payload_json", JSON.stringify(payload));
      fd.append("files[0]", new Blob([opts.file.content], { type: "text/markdown" }), opts.file.name);
      res = await fetch(`${url}?wait=true`, { method: "POST", body: fd });
    } else {
      res = await fetch(`${url}?wait=true`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    }
    if (!res.ok) {
      console.error("[discord] webhook failed", res.status, await res.text().catch(() => ""));
      return null;
    }
    const json = (await res.json().catch(() => null)) as { id?: string } | null;
    return json?.id ?? "sent";
  } catch (e) {
    console.error("[discord] webhook error", e);
    return null;
  }
}

/** Webhooks can delete their own messages. Used when order content is purged. */
export async function discordDelete(messageId: string): Promise<void> {
  const url = await hookUrl();
  if (!url || !/^\d+$/.test(messageId)) return;
  try {
    await fetch(`${url}/messages/${messageId}`, { method: "DELETE" });
  } catch (e) {
    console.error("[discord] delete failed", e);
  }
}
