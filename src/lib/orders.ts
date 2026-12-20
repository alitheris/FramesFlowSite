import "server-only";
import { all, get, run, tx } from "./db";
import type { User } from "./auth";
import { addLedger, balance, hasPaidPlan } from "./credits";
import { postBot } from "./chat";
import { background } from "./background";
import { discordDelete, discordNotify, discordPost } from "./discord";
import { deliveredMail, orderReceivedMail, sendMail } from "./mail";
import { SITE, RETENTION_NOTICE } from "./config";
import { clampStr, cleanUrl, DAY, fmtDate, HOUR, MIN, now, orderCode, uid } from "./util";
import {
  CONTENT_DELETE_HOURS,
  VIDEO_KEEP_DAYS,
  STYLE_LABEL,
  concurrencyLimit,
  deliveryHours,
  normalizeMix,
  quoteCredits,
  revisionRule,
  PLAN_BY_ID,
  type Mix,
  type PlanId,
} from "./plans";

export interface Order {
  id: string;
  code: string;
  user_id: string;
  status: "queued" | "working" | "delivered" | "revision" | "cancelled";
  title: string;
  script_url: string | null;
  voice_url: string | null;
  voice_missing: number;
  ref_url: string | null;
  notes: string | null;
  mix_clips: number;
  mix_stock: number;
  mix_2d: number;
  mix_3d: number;
  est_minutes: number;
  est_credits: number;
  held_credits: number;
  final_minutes: number | null;
  final_credits: number | null;
  breakdown: string | null;
  plan_id: string | null;
  created_at: number;
  due_at: number;
  extra_minutes: number;
  urgent: number;
  delivered_at: number | null;
  video_url: string | null;
  delivery_note: string | null;
  mail_sent_at: number | null;
  content_purged_at: number | null;
  video_purged_at: number | null;
  revisions_used: number;
  discord_msg_id: string | null;
  admin_note: string | null;
}

export const ACTIVE_STATUSES = ["queued", "working", "revision"] as const;
export const REVISION_HOURS = 6;

export const orderMix = (o: Order): Mix => ({ clips: o.mix_clips, stock: o.mix_stock, anim2d: o.mix_2d, anim3d: o.mix_3d });

export function planIsActive(u: Pick<User, "plan_id" | "plan_until">): boolean {
  return !!u.plan_id && !!u.plan_until && u.plan_until > now();
}

export function effectivePlan(u: Pick<User, "plan_id" | "plan_until">): PlanId | null {
  return planIsActive(u) ? (u.plan_id as PlanId) : null;
}

export async function activeOrders(userId: string): Promise<Order[]> {
  return all<Order>("SELECT * FROM orders WHERE user_id = ? AND status IN ('queued','working','revision') ORDER BY created_at", [userId]);
}

export async function userOrders(userId: string): Promise<Order[]> {
  return all<Order>("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", [userId]);
}

export async function getOrderFor(userId: string, id: string): Promise<Order | null> {
  return get<Order>("SELECT * FROM orders WHERE user_id = ? AND (id = ? OR code = ?)", [userId, id, id]);
}

export async function getOrder(id: string): Promise<Order | null> {
  return get<Order>("SELECT * FROM orders WHERE id = ? OR code = ?", [id, id]);
}

/* -------------------------------- Creating -------------------------------- */

export interface OrderInput {
  title: string;
  minutes: number;
  scriptUrl: string;
  voiceUrl: string;
  voiceMissing: boolean;
  refUrl: string;
  notes: string;
  mix: Partial<Mix>;
}

export type OrderErrors = Partial<Record<"title" | "minutes" | "scriptUrl" | "voiceUrl" | "refUrl" | "notes" | "mix" | "form", string>>;

export function validateOrderInput(raw: Partial<OrderInput>): { ok: true; value: { title: string; minutes: number; scriptUrl: string | null; voiceUrl: string; voiceMissing: boolean; refUrl: string | null; notes: string; mix: Mix } } | { ok: false; errors: OrderErrors } {
  const errors: OrderErrors = {};
  const title = clampStr(raw.title, 160);
  if (title.length < 3) errors.title = "Write a topic or title of at least 3 characters, for example: The fall of Constantinople.";
  const minutes = Number(raw.minutes);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 120) errors.minutes = "Enter the video length in minutes, between 1 and 120.";
  const voiceUrl = cleanUrl(raw.voiceUrl ?? "");
  if (!voiceUrl) errors.voiceUrl = "Paste a link to your voiceover file (Google Drive, Dropbox or similar). Set sharing to anyone with the link can view.";
  const scriptRaw = (raw.scriptUrl ?? "").trim();
  const scriptUrl = scriptRaw ? cleanUrl(scriptRaw) : null;
  if (scriptRaw && !scriptUrl) errors.scriptUrl = "That script link does not look right. Paste a full link that starts with https://, or leave it empty.";
  const refRaw = (raw.refUrl ?? "").trim();
  const refUrl = refRaw ? cleanUrl(refRaw) : null;
  if (refRaw && !refUrl) errors.refUrl = "That reference link does not look right. Paste a full link, for example https://youtube.com/watch?v=...";
  const notes = clampStr(raw.notes, 3000);
  const mix = normalizeMix(raw.mix ?? {});
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { title, minutes: Math.round(minutes * 10) / 10, scriptUrl, voiceUrl: voiceUrl as string, voiceMissing: false, refUrl, notes, mix } };
}

export async function createOrder(user: User, raw: Partial<OrderInput>): Promise<{ ok: true; order: Order } | { ok: false; errors: OrderErrors }> {
  const v = validateOrderInput(raw);
  if (!v.ok) return v;
  const val = v.value;

  const plan = effectivePlan(user);
  const limit = concurrencyLimit(plan);
  const active = await activeOrders(user.id);
  if (active.length >= limit) {
    return { ok: false, errors: { form: concurrencyMessage(plan, limit) } };
  }
  const quote = quoteCredits(val.minutes, val.mix);
  const bal = await balance(user.id);
  if (bal < quote.charged) {
    return { ok: false, errors: { form: `This video needs about ${quote.charged} credits and your balance is ${bal}. Reduce the length, shift the mix toward stock footage, or add credits on the pricing page.` } };
  }

  const id = uid("ord");
  const code = orderCode();
  const hours = deliveryHours(val.mix);
  const t = now();
  await tx([
    {
      sql: `INSERT INTO orders (id, code, user_id, status, title, script_url, voice_url, voice_missing, ref_url, notes,
        mix_clips, mix_stock, mix_2d, mix_3d, est_minutes, est_credits, held_credits, plan_id, created_at, due_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [id, code, user.id, "queued", val.title, val.scriptUrl, val.voiceUrl, val.voiceMissing ? 1 : 0, val.refUrl, val.notes, val.mix.clips, val.mix.stock, val.mix.anim2d, val.mix.anim3d, val.minutes, quote.charged, quote.charged, plan, t, t + hours * HOUR],
    },
    { sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [user.id, -quote.charged, "order_hold", id, `Hold for ${code}`, t] },
  ]);
  // Close the open quiz message, if any.
  await run("UPDATE messages SET meta = ? WHERE user_id = ? AND kind = 'quiz' AND meta LIKE '%\"state\":\"open\"%'", [JSON.stringify({ state: "done", orderId: id }), user.id]);
  const order = (await getOrder(id)) as Order;

  await postBot(user.id, `Thanks for submitting everything. Your video ${code} is in the queue and the ${hours} hour timer has started. ${RETENTION_NOTICE}`, "timer", id, { hours });

  // Outbound notifications never block the order.
  background(notifyNewOrder(order, user, hours));
  return { ok: true, order };
}

export function concurrencyMessage(plan: PlanId | null, limit: number): string {
  if (limit >= 2) return `You have reached your concurrent limit, you can make ${limit} concurrent videos. Your next slot opens when one of them is delivered.`;
  return "You can make 1 video at a time on your plan. To make 2 videos at once, upgrade to the Creator Ultra plan.";
}

async function notifyNewOrder(order: Order, user: User, hours: number) {
  const mail = orderReceivedMail({ code: order.code, title: order.title, dueAt: order.due_at, url: `${SITE.url}/orders/${order.code}`, hours });
  await sendMail({ to: user.email, subject: mail.subject, text: mail.text, html: mail.html, kind: "order_received" });
  const brief = orderBriefMarkdown(order, user);
  const paid = await hasPaidPlan(user.id);
  const id = await discordPost({
    title: `New order ${order.code}: ${order.title}`,
    description: brief.slice(0, 3800),
    fields: [
      { name: "Customer", value: `${user.name ?? "No name"} <${user.email}>`, inline: true },
      { name: "Plan", value: user.plan_id ? PLAN_BY_ID[user.plan_id as PlanId]?.name ?? user.plan_id : "No active plan", inline: true },
      { name: "Due", value: fmtDate(order.due_at), inline: true },
      { name: "Badge", value: paid ? "None, paid customer" : "Add the Made with FramesFlow badge (free sample)", inline: false },
    ],
    file: { name: `${order.code}.md`, content: brief },
  });
  if (id) await run("UPDATE orders SET discord_msg_id = ? WHERE id = ?", [id, order.id]);
}

/* -------------------------------- Brief document -------------------------------- */

export function orderBriefMarkdown(o: Order, u: Pick<User, "email" | "name" | "plan_id">): string {
  const mix = orderMix(o);
  const q = quoteCredits(o.est_minutes, mix);
  const lines = [
    `# Order ${o.code}`,
    ``,
    `Topic: ${o.title}`,
    `Customer: ${u.name ?? "No name"} <${u.email}>`,
    `Plan at order: ${o.plan_id ? PLAN_BY_ID[o.plan_id as PlanId]?.name ?? o.plan_id : "No active plan"}`,
    `Submitted: ${fmtDate(o.created_at)}`,
    `Due: ${fmtDate(o.due_at)}${o.extra_minutes ? ` (includes ${o.extra_minutes} extra minutes)` : ""}`,
    `Status: ${o.status}`,
    `Priority: ${o.urgent ? "URGENT" : "Normal"}`,
    ``,
    `## Video`,
    `Length: ${o.est_minutes} minutes`,
    `Style mix: ${(["clips", "stock", "anim2d", "anim3d"] as const).map((k) => `${STYLE_LABEL[k]} ${mix[k]}%`).join(", ")}`,
    `Estimated credits: ${q.raw} exact, ${o.est_credits} held`,
    ``,
    `## Links`,
    `Voiceover: ${o.voice_url ?? "Deleted"}`,
    `Script (optional): ${o.content_purged_at ? "Deleted" : o.script_url ?? "None"}`,
    `Reference video: ${o.ref_url ?? "None"}`,
    ``,
    `## Notes from the customer`,
    o.notes || "None",
  ];
  return lines.join("\n");
}

/* -------------------------------- Admin actions -------------------------------- */

export async function addTime(orderId: string, minutes: number): Promise<void> {
  const m = Math.max(-24 * 60, Math.min(7 * 24 * 60, Math.round(minutes)));
  await run("UPDATE orders SET due_at = due_at + ?, extra_minutes = extra_minutes + ? WHERE id = ?", [m * MIN, m, orderId]);
  const o = await getOrder(orderId);
  if (o) await postBot(o.user_id, `We added ${m} minutes to your delivery time for ${o.code}. Your countdown has been updated.`, "notice", o.id);
}

export async function setStatus(orderId: string, status: Order["status"]): Promise<void> {
  await run("UPDATE orders SET status = ? WHERE id = ? AND status NOT IN ('delivered','cancelled')", [status, orderId]);
}

export async function setUrgent(orderId: string, urgent: boolean): Promise<void> {
  await run("UPDATE orders SET urgent = ? WHERE id = ?", [urgent ? 1 : 0, orderId]);
}

export async function cancelOrder(orderId: string): Promise<boolean> {
  const o = await getOrder(orderId);
  /* A video that was already delivered and charged cannot be cancelled, even while a revision is open. */
  if (!o || o.status === "delivered" || o.status === "cancelled" || o.delivered_at) return false;
  await tx([
    { sql: "UPDATE orders SET status = 'cancelled', held_credits = 0 WHERE id = ?", args: [o.id] },
    ...(o.held_credits ? [{ sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [o.user_id, o.held_credits, "order_release", o.id, `Order ${o.code} cancelled`, now()] }] : []),
  ]);
  await postBot(o.user_id, `Your order ${o.code} was cancelled and ${o.held_credits} held credits were returned to your balance.`, "notice", o.id);
  return true;
}

export interface DeliverInput {
  videoUrl: string;
  finalMinutes: number;
  finalMix: Partial<Mix>;
  note?: string;
}

/** Deliver or re-deliver a video. Credits are settled on the first delivery only. */
export async function deliverOrder(orderId: string, input: DeliverInput): Promise<{ ok: true; charged: number; raw: number } | { ok: false; error: string }> {
  const o = await getOrder(orderId);
  if (!o) return { ok: false, error: "Order not found." };
  if (o.status === "cancelled") return { ok: false, error: "This order was cancelled." };
  const url = cleanUrl(input.videoUrl);
  if (!url) return { ok: false, error: "Paste a full video link that starts with https://." };

  const t = now();
  const firstDelivery = o.final_credits === null;
  let charged = o.final_credits ?? 0;
  let raw = 0;
  const stmts: Array<{ sql: string; args: any[] }> = [];

  if (firstDelivery) {
    const q = quoteCredits(Number(input.finalMinutes) || o.est_minutes, input.finalMix);
    charged = q.charged;
    raw = q.raw;
    if (o.held_credits) stmts.push({ sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [o.user_id, o.held_credits, "order_release", o.id, `Hold released for ${o.code}`, t] });
    stmts.push({ sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [o.user_id, -charged, "order_charge", o.id, `${o.code}: ${q.minutes} min, ${q.raw} exact credits, ${charged} charged`, t] });
    stmts.push({
      sql: "UPDATE orders SET final_minutes = ?, final_credits = ?, breakdown = ?, held_credits = 0 WHERE id = ?",
      args: [q.minutes, charged, JSON.stringify(q), o.id],
    });
  }
  stmts.push({
    sql: "UPDATE orders SET status = 'delivered', delivered_at = ?, video_url = ?, delivery_note = ?, video_purged_at = NULL, content_purged_at = NULL, mail_sent_at = NULL WHERE id = ?",
    args: [t, url, clampStr(input.note, 1000) || null, o.id],
  });
  stmts.push({ sql: "UPDATE revisions SET status = 'done' WHERE order_id = ? AND status = 'open'", args: [o.id] });
  await tx(stmts);
  await postBot(
    o.user_id,
    `Your video for ${o.code} is ready. Open your order page to watch and download it. ${RETENTION_NOTICE}`,
    "delivery",
    o.id,
  );
  return { ok: true, charged, raw };
}

export async function sendDeliveryEmail(orderId: string): Promise<{ ok: boolean; error?: string }> {
  const o = await getOrder(orderId);
  if (!o || o.status !== "delivered") return { ok: false, error: "Deliver the video first." };
  const u = await get<User>("SELECT * FROM users WHERE id = ?", [o.user_id]);
  if (!u) return { ok: false, error: "User not found." };
  const rev = await revisionState(u, o);
  const mail = deliveredMail({ code: o.code, title: o.title, url: `${SITE.url}/orders/${o.code}`, revisionsLeft: rev.summary });
  const r = await sendMail({ to: u.email, subject: mail.subject, text: mail.text, html: mail.html, kind: "delivered" });
  if (r.ok) await run("UPDATE orders SET mail_sent_at = ? WHERE id = ?", [now(), o.id]);
  return r;
}

/* -------------------------------- Revisions -------------------------------- */

export interface RevisionState {
  allowed: boolean;
  remaining: number;
  summary: string;
  reason?: string;
}

export async function revisionState(u: User, o: Order): Promise<RevisionState> {
  const plan = effectivePlan(u);
  const rule = revisionRule(plan);
  if (rule.per === "none") return { allowed: false, remaining: 0, summary: "Revisions are included with paid plans.", reason: "Revisions come with a paid plan. Your plan period has ended or you have not bought one yet." };
  if (rule.per === "video") {
    const left = Math.max(0, rule.count - o.revisions_used);
    return { allowed: left > 0, remaining: left, summary: `${left} of ${rule.count} revision${rule.count === 1 ? "" : "s"} left for this video.`, reason: left > 0 ? undefined : "You used the revision for this video." };
  }
  let used = u.rev_used;
  const start = u.rev_window_start;
  if (!start || now() > start + 30 * DAY) used = 0;
  const left = Math.max(0, rule.count - used);
  return { allowed: left > 0, remaining: left, summary: `${left} of ${rule.count} revisions left this month.`, reason: left > 0 ? undefined : "You have used all revisions for this month. They reset 30 days after your first revision of the period." };
}

export async function requestRevision(u: User, orderId: string, noteRaw: string, linksRaw: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const o = await getOrderFor(u.id, orderId);
  if (!o) return { ok: false, error: "Order not found." };
  if (o.status !== "delivered") return { ok: false, error: "Revisions can be requested after your video is delivered." };
  if (o.video_purged_at) return { ok: false, error: "This video was already deleted from our server. Start a new order." };
  const note = clampStr(noteRaw, 3000);
  if (note.length < 10) return { ok: false, error: "Describe what to change in at least 10 characters. Timestamps help, for example: at 02:10 replace the map." };
  const st = await revisionState(u, o);
  if (!st.allowed) return { ok: false, error: st.reason ?? "No revisions left." };

  const rule = revisionRule(effectivePlan(u));
  const t = now();
  const stmts: Array<{ sql: string; args: any[] }> = [
    { sql: "INSERT INTO revisions (id, order_id, user_id, note, links, created_at) VALUES (?,?,?,?,?,?)", args: [uid("rev"), o.id, u.id, note, clampStr(linksRaw, 1500) || null, t] },
    { sql: "UPDATE orders SET status = 'revision', due_at = ?, extra_minutes = 0, revisions_used = revisions_used + 1 WHERE id = ?", args: [t + REVISION_HOURS * HOUR, o.id] },
  ];
  if (rule.per === "month") {
    const fresh = !u.rev_window_start || t > u.rev_window_start + 30 * DAY;
    stmts.push({ sql: "UPDATE users SET rev_window_start = ?, rev_used = ? WHERE id = ?", args: [fresh ? t : u.rev_window_start, fresh ? 1 : u.rev_used + 1, u.id] });
  }
  await tx(stmts);
  await postBot(u.id, `Revision requested for ${o.code}. A new ${REVISION_HOURS} hour timer has started.`, "timer", o.id, { hours: REVISION_HOURS });
  discordNotify({
    title: `Revision requested: ${o.code}`,
    description: note,
    fields: [
      { name: "Customer", value: u.email, inline: true },
      { name: "Topic", value: o.title, inline: true },
      { name: "Extra links", value: clampStr(linksRaw, 900) || "none" },
    ],
    color: 0xf2b84b,
  });
  return { ok: true };
}

/* -------------------------------- Retention purge -------------------------------- */

/** Deletes customer content 2 hours after delivery and the video 6 days after delivery. */
export async function runPurge(): Promise<{ content: number; videos: number }> {
  const t = now();
  const content = await all<Order>("SELECT * FROM orders WHERE status = 'delivered' AND content_purged_at IS NULL AND delivered_at IS NOT NULL AND delivered_at <= ?", [t - CONTENT_DELETE_HOURS * HOUR]);
  for (const o of content) {
    await run("UPDATE orders SET script_url = NULL, voice_url = NULL, ref_url = NULL, notes = NULL, content_purged_at = ? WHERE id = ?", [t, o.id]);
    if (o.discord_msg_id) await discordDelete(o.discord_msg_id);
    await run("UPDATE orders SET discord_msg_id = NULL WHERE id = ?", [o.id]);
  }
  const videos = await all<Order>("SELECT * FROM orders WHERE status = 'delivered' AND video_purged_at IS NULL AND delivered_at IS NOT NULL AND delivered_at <= ?", [t - VIDEO_KEEP_DAYS * DAY]);
  for (const o of videos) {
    await run("UPDATE orders SET video_url = NULL, video_purged_at = ?, delivery_note = NULL WHERE id = ?", [t, o.id]);
  }
  return { content: content.length, videos: videos.length };
}

/* -------------------------------- Video links -------------------------------- */

export interface VideoLink {
  kind: "file" | "youtube" | "drive" | "other";
  embed: string | null;
  download: string;
}

/** Turns a pasted share link into something we can play and download. */
export function resolveVideoLink(url: string): VideoLink {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "drive.google.com") {
      const m = u.pathname.match(/\/file\/d\/([\w-]+)/) || [null, u.searchParams.get("id")];
      const id = m[1];
      if (id) return { kind: "drive", embed: `https://drive.google.com/file/d/${id}/preview`, download: `https://drive.google.com/uc?export=download&id=${id}` };
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
      const id = host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v");
      if (id && /^[\w-]{11}$/.test(id)) return { kind: "youtube", embed: `https://www.youtube-nocookie.com/embed/${id}`, download: url };
    }
    if (host.endsWith("dropbox.com")) {
      const d = new URL(url);
      d.searchParams.set("dl", "1");
      const raw = new URL(url);
      raw.searchParams.set("raw", "1");
      raw.searchParams.delete("dl");
      return { kind: "file", embed: raw.toString(), download: d.toString() };
    }
    if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(u.pathname + u.search)) return { kind: "file", embed: url, download: url };
  } catch {}
  return { kind: "other", embed: null, download: url };
}
