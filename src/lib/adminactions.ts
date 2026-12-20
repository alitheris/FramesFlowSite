import "server-only";
import { all, get, run, setSetting, tx } from "./db";
import type { User } from "./auth";
import { addLedger, balance } from "./credits";
import { postBot, postMessage } from "./chat";
import { isAdminEmail } from "./config";
import { normCode } from "./coupons";
import { discordPost, validWebhook } from "./discord";
import { customMail, refundUpdateMail, sendMail } from "./mail";
import { addTime, cancelOrder, deliverOrder, getOrder, runPurge, sendDeliveryEmail, setStatus, setUrgent } from "./orders";
import { markPaid, type Purchase } from "./payments";
import { PLAN_BY_ID, usd, type PlanId } from "./plans";
import { recipientCount } from "./admin";
import { clampStr, DAY, isEmail, now } from "./util";

type Body = Record<string, unknown>;
export type ActionResult = { ok: true; message: string; [k: string]: unknown } | { ok: false; error: string };
type Handler = (b: Body, ctx: { admin: User }) => Promise<ActionResult>;

const ok = (message: string, extra: Record<string, unknown> = {}): ActionResult => ({ ok: true, message, ...extra });
const fail = (error: string): ActionResult => ({ ok: false, error });
const s = (v: unknown, max = 500) => clampStr(v, max);
const int = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.trunc(x) : NaN;
};
const yes = (v: unknown) => v === true || v === "true" || v === "on" || v === 1 || v === "1";

/** Date input (YYYY-MM-DD) to UTC milliseconds. */
function dateMs(v: unknown, endOfDay: boolean): number | null | "bad" {
  const t = s(v, 20);
  if (!t) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return "bad";
  const ms = Date.parse(`${t}T${endOfDay ? "23:59:59" : "00:00:00"}Z`);
  return Number.isFinite(ms) ? ms : "bad";
}

/* -------------------------------- Orders -------------------------------- */

const orderAddTime: Handler = async (b) => {
  const minutes = int(b.minutes);
  if (!Number.isFinite(minutes) || minutes === 0 || minutes < -1440 || minutes > 10080) return fail("Enter a number of minutes between -1440 and 10080, not zero.");
  const o = await getOrder(s(b.id, 60));
  if (!o) return fail("Order not found.");
  if (o.status === "delivered" || o.status === "cancelled") return fail("This order is already closed.");
  await addTime(o.id, minutes);
  return ok(`${minutes > 0 ? "Added" : "Removed"} ${Math.abs(minutes)} minutes. The customer's timer was updated and the chat has a notice.`);
};

const orderStatus: Handler = async (b) => {
  const status = s(b.status, 20);
  if (!["queued", "working", "revision"].includes(status)) return fail("Choose queued, working or revision.");
  const o = await getOrder(s(b.id, 60));
  if (!o) return fail("Order not found.");
  if (o.status === "delivered" || o.status === "cancelled") return fail("This order is already closed.");
  await setStatus(o.id, status as "queued" | "working" | "revision");
  return ok(`Status set to ${status}.`);
};

const orderUrgent: Handler = async (b) => {
  const o = await getOrder(s(b.id, 60));
  if (!o) return fail("Order not found.");
  await setUrgent(o.id, yes(b.urgent));
  return ok(yes(b.urgent) ? "Marked urgent." : "Urgent flag removed.");
};

const orderCancel: Handler = async (b) => {
  const done = await cancelOrder(s(b.id, 60));
  return done ? ok("Order cancelled and the held credits were returned to the customer.") : fail("This order cannot be cancelled. It is already delivered or cancelled.");
};

const orderDeliver: Handler = async (b) => {
  const o = await getOrder(s(b.id, 60));
  if (!o) return fail("Order not found.");
  const finalMinutes = Number(b.finalMinutes);
  if (!Number.isFinite(finalMinutes) || finalMinutes <= 0 || finalMinutes > 240) return fail("Enter the finished length in minutes, for example 8.5.");
  const mixIn = (b.mix ?? {}) as Record<string, unknown>;
  const mix = { clips: Number(mixIn.clips) || 0, stock: Number(mixIn.stock) || 0, anim2d: Number(mixIn.anim2d) || 0, anim3d: Number(mixIn.anim3d) || 0 };
  const r = await deliverOrder(o.id, { videoUrl: s(b.videoUrl, 1000), finalMinutes, finalMix: mix, note: s(b.note, 1000) });
  if (!r.ok) return fail(r.error);
  let mailNote = "";
  if (yes(b.sendEmail)) {
    const m = await sendDeliveryEmail(o.id);
    mailNote = m.ok ? " Delivery email sent." : ` The delivery email failed: ${m.error ?? "unknown error"}. Use the send button to retry.`;
  }
  const first = o.final_credits === null;
  return ok(first ? `Delivered. ${r.charged} credits charged (${r.raw} exact, rounded down).${mailNote}` : `Delivered again. No extra credits were charged.${mailNote}`);
};

const orderEmail: Handler = async (b) => {
  const r = await sendDeliveryEmail(s(b.id, 60));
  return r.ok ? ok("Delivery email sent.") : fail(r.error ?? "The email could not be sent.");
};

const orderNote: Handler = async (b) => {
  const o = await getOrder(s(b.id, 60));
  if (!o) return fail("Order not found.");
  await run("UPDATE orders SET admin_note = ? WHERE id = ?", [s(b.note, 2000) || null, o.id]);
  return ok("Note saved. Only admins can see it.");
};

const orderMessage: Handler = async (b) => {
  const o = await getOrder(s(b.id, 60));
  if (!o) return fail("Order not found.");
  const text = s(b.text, 1500);
  if (text.length < 2) return fail("Write a message first.");
  await postMessage(o.user_id, "admin", text, "text", o.id);
  return ok("Message sent to the customer's order chat.");
};

/* -------------------------------- Users -------------------------------- */

const userCredits: Handler = async (b, { admin }) => {
  const delta = int(b.delta);
  const note = s(b.note, 200);
  if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 100000) return fail("Enter a whole number of credits, positive to add or negative to remove.");
  if (note.length < 3) return fail("Add a short reason. It is saved in the credit history.");
  const u = await get<{ id: string }>("SELECT id FROM users WHERE id = ?", [s(b.id, 60)]);
  if (!u) return fail("User not found.");
  await addLedger(u.id, delta, "admin", admin.id, note);
  await postBot(u.id, delta > 0 ? `Support added ${delta} credit${delta === 1 ? "" : "s"} to your account. ${note}` : `Support removed ${Math.abs(delta)} credit${delta === -1 ? "" : "s"} from your account. ${note}`, "notice");
  return ok(`${delta > 0 ? "Added" : "Removed"} ${Math.abs(delta)} credits. New balance: ${await balance(u.id)}.`);
};

const userPlan: Handler = async (b) => {
  const u = await get<{ id: string }>("SELECT id FROM users WHERE id = ?", [s(b.id, 60)]);
  if (!u) return fail("User not found.");
  const planId = s(b.planId, 20);
  if (planId === "none") {
    await run("UPDATE users SET plan_id = NULL, plan_until = NULL WHERE id = ?", [u.id]);
    return ok("Plan removed. The credit balance is unchanged.");
  }
  if (!(planId in PLAN_BY_ID)) return fail("Choose a plan.");
  const days = int(b.days || 30);
  if (!Number.isFinite(days) || days < 1 || days > 730) return fail("Days must be between 1 and 730.");
  await run("UPDATE users SET plan_id = ?, plan_until = ? WHERE id = ?", [planId, now() + days * DAY, u.id]);
  return ok(`${PLAN_BY_ID[planId as PlanId].name} plan set for ${days} days. No credits were added; use the credit form for that.`);
};

const userBlock: Handler = async (b, { admin }) => {
  const id = s(b.id, 60);
  if (id === admin.id) return fail("You cannot block your own account.");
  const u = await get<{ id: string; email: string }>("SELECT id, email FROM users WHERE id = ?", [id]);
  if (!u) return fail("User not found.");
  if (isAdminEmail(u.email)) return fail("Remove this address from ADMIN_EMAILS before blocking it.");
  const block = yes(b.blocked);
  await run("UPDATE users SET blocked = ? WHERE id = ?", [block ? 1 : 0, u.id]);
  if (block) await run("DELETE FROM sessions WHERE user_id = ?", [u.id]);
  return ok(block ? "User blocked and signed out everywhere." : "User unblocked.");
};

const userNote: Handler = async (b) => {
  await run("UPDATE users SET notes = ? WHERE id = ?", [s(b.note, 2000) || null, s(b.id, 60)]);
  return ok("Note saved.");
};

/* -------------------------------- Coupons -------------------------------- */

const couponSave: Handler = async (b) => {
  const code = normCode(s(b.code, 40));
  if (code.length < 3) return fail("The code needs at least 3 letters or numbers.");
  const kind = s(b.kind, 10);
  if (!["percent", "fixed", "sample"].includes(kind)) return fail("Choose percent, fixed or free credits.");
  let value = Number(b.value);
  if (!Number.isFinite(value) || value <= 0) return fail("Enter a value above zero.");
  if (kind === "percent") {
    value = Math.round(value);
    if (value > 100) return fail("A percent discount is between 1 and 100.");
  } else if (kind === "fixed") {
    value = Math.round(value * 100);
  } else {
    value = Math.round(value);
    if (value > 1000) return fail("Free credits are limited to 1000 per code.");
  }
  const plansIn = Array.isArray(b.plans) ? (b.plans as unknown[]).map((p) => String(p)).filter((p) => p in PLAN_BY_ID) : [];
  const plans = kind === "sample" || plansIn.length === 0 ? null : JSON.stringify(plansIn);
  const maxUses = b.maxUses === "" || b.maxUses == null ? null : int(b.maxUses);
  if (maxUses !== null && (!Number.isFinite(maxUses) || maxUses < 1)) return fail("Max uses must be a whole number of 1 or more, or empty for no limit.");
  const perUser = int(b.perUser || 1);
  if (!Number.isFinite(perUser) || perUser < 1 || perUser > 100) return fail("Uses per customer must be between 1 and 100.");
  const startsAt = dateMs(b.startsAt, false);
  const expiresAt = dateMs(b.expiresAt, true);
  if (startsAt === "bad" || expiresAt === "bad") return fail("Dates must look like 2026-12-31.");
  if (startsAt && expiresAt && expiresAt < startsAt) return fail("The end date is before the start date.");
  await run(
    `INSERT INTO coupons (code, kind, value, plans, max_uses, per_user, starts_at, expires_at, active, note, created_at)
     VALUES (?,?,?,?,?,?,?,?,1,?,?)
     ON CONFLICT(code) DO UPDATE SET kind = excluded.kind, value = excluded.value, plans = excluded.plans, max_uses = excluded.max_uses,
       per_user = excluded.per_user, starts_at = excluded.starts_at, expires_at = excluded.expires_at, note = excluded.note`,
    [code, kind, value, plans, maxUses, perUser, startsAt, expiresAt, s(b.note, 200) || null, now()],
  );
  return ok(`Coupon ${code} saved.`);
};

const couponToggle: Handler = async (b) => {
  const r = await run("UPDATE coupons SET active = ? WHERE code = ?", [yes(b.active) ? 1 : 0, normCode(s(b.code, 40))]);
  return r.changes ? ok(yes(b.active) ? "Coupon switched on." : "Coupon switched off.") : fail("Coupon not found.");
};

const couponDelete: Handler = async (b) => {
  const c = await get<{ used: number }>("SELECT used FROM coupons WHERE code = ?", [normCode(s(b.code, 40))]);
  if (!c) return fail("Coupon not found.");
  if (Number(c.used) > 0) return fail("This coupon has been used, so it is kept for the record. Switch it off instead.");
  await run("DELETE FROM coupons WHERE code = ?", [normCode(s(b.code, 40))]);
  return ok("Coupon deleted.");
};

/* -------------------------------- Payments and refunds -------------------------------- */

const purchaseApprove: Handler = async (b) => {
  const done = await markPaid(s(b.id, 60), "approved-by-admin");
  return done ? ok("Payment approved. The credits and plan were added and the customer was told in chat.") : fail("This purchase is not pending, so nothing changed.");
};

const purchaseCancel: Handler = async (b) => {
  const r = await run("UPDATE purchases SET status = 'cancelled' WHERE id = ? AND status = 'pending'", [s(b.id, 60)]);
  return r.changes ? ok("Pending purchase cancelled.") : fail("Only pending purchases can be cancelled.");
};

const purchaseRefund: Handler = async (b) => {
  const p = await get<Purchase>("SELECT * FROM purchases WHERE id = ?", [s(b.id, 60)]);
  if (!p) return fail("Purchase not found.");
  if (p.status !== "paid") return fail("Only paid purchases can be marked refunded.");
  const takeBack = int(b.takeBack ?? 0);
  if (!Number.isFinite(takeBack) || takeBack < 0 || takeBack > p.credits) return fail(`Credits to take back must be between 0 and ${p.credits}.`);
  const u = await get<User>("SELECT * FROM users WHERE id = ?", [p.user_id]);
  const t = now();
  const stmts: Array<{ sql: string; args: Array<string | number | null> }> = [{ sql: "UPDATE purchases SET status = 'refunded' WHERE id = ? AND status = 'paid'", args: [p.id] }];
  if (takeBack > 0) stmts.push({ sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [p.user_id, -takeBack, "refund", p.id, `Refund of ${PLAN_BY_ID[p.plan_id].name} purchase`, t] });
  if (yes(b.endPlan) && u?.plan_id === p.plan_id) stmts.push({ sql: "UPDATE users SET plan_until = ? WHERE id = ?", args: [t, p.user_id] });
  await tx(stmts);
  const note = s(b.note, 500) || `Your ${PLAN_BY_ID[p.plan_id].name} purchase of ${usd(p.amount_cents / 100, 2)} was refunded. Refunds appear on your statement within a few business days, depending on your bank.`;
  await postBot(p.user_id, `Your purchase was marked refunded. ${takeBack > 0 ? `${takeBack} credits were removed from your balance.` : "Your credits were kept."}`, "notice");
  if (u && yes(b.notify)) {
    const m = refundUpdateMail({ status: "refunded", note });
    await sendMail({ to: u.email, subject: m.subject, text: m.text, html: m.html, kind: "refund_update" });
  }
  return ok(`Marked refunded. ${takeBack} credits taken back. Send the money back from your payment dashboard: this console does not move money.`);
};

const REFUND_STATUS = ["new", "reviewing", "approved", "refunded", "declined"];

const refundUpdate: Handler = async (b) => {
  const status = s(b.status, 20);
  if (!REFUND_STATUS.includes(status)) return fail("Choose a status from the list.");
  const r = await get<{ email: string }>("SELECT email FROM refunds WHERE id = ?", [s(b.id, 60)]);
  if (!r) return fail("Refund request not found.");
  const note = s(b.note, 1500);
  await run("UPDATE refunds SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?", [status, note || null, now(), s(b.id, 60)]);
  if (yes(b.notify)) {
    const m = refundUpdateMail({ status, note: note || "We will write again if we need anything else." });
    const sent = await sendMail({ to: r.email, subject: m.subject, text: m.text, html: m.html, kind: "refund_update" });
    return sent.ok ? ok("Saved and emailed the customer.") : fail(`Saved, but the email failed: ${sent.error ?? "unknown error"}.`);
  }
  return ok("Saved.");
};

const contactHandled: Handler = async (b) => {
  await run("UPDATE contacts SET handled = ? WHERE id = ?", [yes(b.handled) ? 1 : 0, s(b.id, 60)]);
  return ok(yes(b.handled) ? "Marked handled." : "Marked open.");
};

/* -------------------------------- Email -------------------------------- */

const MAX_BULK = 500;

const emailSend: Handler = async (b) => {
  const subject = s(b.subject, 160);
  const body = s(b.body, 8000);
  if (subject.length < 3) return fail("Add a subject of at least 3 characters.");
  if (body.length < 10) return fail("Write the message. It needs at least 10 characters.");
  const mode = s(b.mode, 10) || "one";
  const mail = customMail(subject, body);

  if (mode === "one") {
    const to = s(b.to, 200).toLowerCase();
    if (!isEmail(to)) return fail("Enter a valid recipient email address.");
    const r = await sendMail({ to, subject: mail.subject, text: mail.text, html: mail.html, kind: "custom" });
    return r.ok ? ok(`Email sent to ${to}.`) : fail(`The email failed: ${r.error ?? "unknown error"}.`);
  }

  if (!["all", "buyers", "active"].includes(mode)) return fail("Choose who should receive the email.");
  if (!yes(b.confirm)) return fail("Tick the confirmation box before sending to a group.");
  const sql =
    mode === "all"
      ? "SELECT email FROM users WHERE blocked = 0 AND marketing_ok = 1 ORDER BY id LIMIT ?"
      : mode === "buyers"
        ? "SELECT email FROM users WHERE blocked = 0 AND marketing_ok = 1 AND EXISTS (SELECT 1 FROM purchases p WHERE p.user_id = users.id AND p.status = 'paid') ORDER BY id LIMIT ?"
        : "SELECT email FROM users WHERE blocked = 0 AND marketing_ok = 1 AND plan_until > ? ORDER BY id LIMIT ?";
  const rows = await all<{ email: string }>(sql, mode === "active" ? [now(), MAX_BULK] : [MAX_BULK]);
  let sent = 0;
  let failed = 0;
  for (const r of rows) {
    const res = await sendMail({ to: r.email, subject: mail.subject, text: mail.text, html: mail.html, kind: "custom_bulk" });
    if (res.ok) sent += 1;
    else failed += 1;
  }
  const total = await recipientCount(mode);
  const capped = total > MAX_BULK ? ` Only the first ${MAX_BULK} of ${total} were sent; send again to continue.` : "";
  return failed ? fail(`${sent} sent, ${failed} failed. Check the mail log below.${capped}`) : ok(`${sent} emails sent.${capped}`);
};

const emailCount: Handler = async (b) => ok("Counted.", { count: await recipientCount(s(b.mode, 10) || "one") });

/* -------------------------------- Bot answers and settings -------------------------------- */

const botSave: Handler = async (b) => {
  const question = s(b.question, 200);
  const keywords = s(b.keywords, 400);
  const answer = s(b.answer, 1500);
  if (question.length < 3) return fail("Write the question at least 3 characters long.");
  if (!keywords) return fail("Add keywords separated by commas. The bot matches on them.");
  if (answer.length < 3) return fail("Write the answer.");
  const id = int(b.id);
  const enabled = b.enabled === undefined ? 1 : yes(b.enabled) ? 1 : 0;
  if (Number.isFinite(id) && id > 0) {
    const r = await run("UPDATE qa SET question = ?, keywords = ?, answer = ?, enabled = ? WHERE id = ?", [question, keywords, answer, enabled, id]);
    return r.changes ? ok("Answer updated.") : fail("Answer not found.");
  }
  await run("INSERT INTO qa (question, keywords, answer, enabled) VALUES (?,?,?,?)", [question, keywords, answer, enabled]);
  return ok("Answer added.");
};

const botDelete: Handler = async (b) => {
  const r = await run("DELETE FROM qa WHERE id = ?", [int(b.id)]);
  return r.changes ? ok("Answer deleted.") : fail("Answer not found.");
};

const settingsSave: Handler = async (b) => {
  const hook = s(b.discord_webhook_url, 300);
  if (hook && !validWebhook(hook)) return fail("That is not a Discord webhook address. It looks like https://discord.com/api/webhooks/123456/token.");
  await setSetting("discord_webhook_url", hook);
  await setSetting("payment_mode_note", s(b.payment_mode_note, 1500));
  await setSetting("support_note", s(b.support_note, 1500));
  return ok("Settings saved.");
};

const discordTest: Handler = async () => {
  const id = await discordPost({ title: "FramesFlow test message", description: "If you can read this, order copies will arrive in this channel." });
  return id ? ok("Test message posted to Discord.") : fail("Nothing was posted. Save a valid webhook address first, then try again.");
};

const systemPurge: Handler = async () => {
  const r = await runPurge();
  return ok(`Retention purge ran. Customer content deleted on ${r.content} orders and finished videos deleted on ${r.videos} orders.`);
};

export const ACTIONS: Record<string, Handler> = {
  "order.addTime": orderAddTime,
  "order.status": orderStatus,
  "order.urgent": orderUrgent,
  "order.cancel": orderCancel,
  "order.deliver": orderDeliver,
  "order.email": orderEmail,
  "order.note": orderNote,
  "order.message": orderMessage,
  "user.credits": userCredits,
  "user.plan": userPlan,
  "user.block": userBlock,
  "user.note": userNote,
  "coupon.save": couponSave,
  "coupon.toggle": couponToggle,
  "coupon.delete": couponDelete,
  "purchase.approve": purchaseApprove,
  "purchase.cancel": purchaseCancel,
  "purchase.refund": purchaseRefund,
  "refund.update": refundUpdate,
  "contact.handled": contactHandled,
  "email.send": emailSend,
  "email.count": emailCount,
  "bot.save": botSave,
  "bot.delete": botDelete,
  "settings.save": settingsSave,
  "discord.test": discordTest,
  "system.purge": systemPurge,
};
