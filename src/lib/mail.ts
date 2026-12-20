import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { run } from "./db";
import { RETENTION_NOTICE, SITE } from "./config";
import { escapeHtml, now } from "./util";

const g = globalThis as unknown as { __ffMail?: Transporter | null };

function transport(): Transporter | null {
  if (g.__ffMail !== undefined) return g.__ffMail;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    g.__ffMail = null;
    return null;
  }
  const port = Number(process.env.SMTP_PORT || 465);
  g.__ffMail = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.zoho.com",
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return g.__ffMail;
}

export interface MailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind?: string;
  replyTo?: string;
}

export async function sendMail(m: MailInput): Promise<{ ok: boolean; error?: string }> {
  const t = transport();
  const from = process.env.MAIL_FROM || `FramesFlow <${process.env.SMTP_USER || "admin@framesflow.online"}>`;
  if (!t) {
    // Development fallback: print instead of sending. Never happens in production with SMTP set.
    console.log(`\n[mail:console] to=${m.to} subject="${m.subject}"\n${m.text}\n`);
    await run("INSERT INTO mail_log (to_addr, subject, kind, status, created_at) VALUES (?,?,?,?,?)", [m.to, m.subject, m.kind ?? null, "console", now()]);
    return { ok: true };
  }
  try {
    await t.sendMail({ from, to: m.to, subject: m.subject, text: m.text, html: m.html, replyTo: m.replyTo || SITE.contactEmail });
    await run("INSERT INTO mail_log (to_addr, subject, kind, status, created_at) VALUES (?,?,?,?,?)", [m.to, m.subject, m.kind ?? null, "sent", now()]);
    return { ok: true };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await run("INSERT INTO mail_log (to_addr, subject, kind, status, error, created_at) VALUES (?,?,?,?,?,?)", [m.to, m.subject, m.kind ?? null, "failed", error.slice(0, 500), now()]);
    return { ok: false, error };
  }
}

/* ------------------------------ Templates ------------------------------ */

const C = { ink: "#020202", forest: "#17200e", lime: "#d0f966", paper: "#fdfdfd", mist: "#dedede" };

export function shell(title: string, bodyHtml: string, cta?: { label: string; href: string }): string {
  const button = cta
    ? `<p style="margin:28px 0 8px"><a href="${escapeHtml(cta.href)}" style="background:${C.lime};color:${C.ink};text-decoration:none;font-weight:700;padding:13px 22px;border-radius:6px;display:inline-block">${escapeHtml(cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:${C.mist};padding:24px;font-family:Arial,Helvetica,sans-serif;color:${C.ink}">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;background:${C.paper};border-radius:10px;overflow:hidden">
<tr><td style="background:${C.ink};padding:20px 28px"><span style="display:inline-block;background:${C.lime};color:${C.ink};font-weight:800;border-radius:6px;padding:4px 8px;font-size:15px;letter-spacing:-0.5px">ff</span> <span style="color:${C.paper};font-weight:700;font-size:17px;margin-left:8px">FramesFlow</span></td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">
<h1 style="font-size:21px;line-height:1.25;margin:0 0 14px">${escapeHtml(title)}</h1>
${bodyHtml}${button}
</td></tr>
<tr><td style="background:${C.forest};color:${C.mist};padding:18px 28px;font-size:12px;line-height:1.5">
${escapeHtml(RETENTION_NOTICE)}<br><br>FramesFlow, a project of ${SITE.parent}. Questions: <a style="color:${C.lime}" href="mailto:${SITE.contactEmail}">${SITE.contactEmail}</a>
</td></tr></table></td></tr></table></body></html>`;
}

export const p = (s: string) => `<p style="margin:0 0 12px">${s}</p>`;

export function otpMail(code: string) {
  return {
    subject: `Your FramesFlow sign-in code: ${code}`,
    text: `Your FramesFlow sign-in code is ${code}. It expires in 10 minutes. If you did not ask for it, ignore this email.`,
    html: shell("Your sign-in code", p("Enter this code to sign in. It expires in 10 minutes.") + `<p style="font-size:34px;letter-spacing:8px;font-weight:700;margin:16px 0;font-family:Consolas,monospace">${code}</p>` + p("If you did not request this, you can ignore this email.")),
  };
}

export function orderReceivedMail(o: { code: string; title: string; dueAt: number; url: string; hours: number }) {
  const due = new Date(o.dueAt).toUTCString();
  return {
    subject: `Order ${o.code} received: ${o.title}`,
    text: `We received your order ${o.code} for "${o.title}". Your video is due within ${o.hours} hours (by ${due}). Track it here: ${o.url}\n\n${RETENTION_NOTICE}`,
    html: shell(`We have your order, ${o.code}`, p(`Topic: <b>${escapeHtml(o.title)}</b>`) + p(`Your video is due within <b>${o.hours} hours</b>, by ${escapeHtml(due)}. The countdown is live on your order page.`), { label: "Open my order", href: o.url }),
  };
}

export function deliveredMail(o: { code: string; title: string; url: string; revisionsLeft: string }) {
  return {
    subject: `Your video is ready: ${o.title}`,
    text: `Your video "${o.title}" (order ${o.code}) is complete and ready to download. Open it here: ${o.url}\n\nRevisions: ${o.revisionsLeft}\n\n${RETENTION_NOTICE}`,
    html: shell(
      "Your video is complete",
      p(`Your video <b>${escapeHtml(o.title)}</b> (order ${o.code}) is finished. You can watch and download it from your order page.`) + p(`Revisions: ${escapeHtml(o.revisionsLeft)}`),
      { label: "Watch and download", href: o.url },
    ),
  };
}

export function refundUpdateMail(o: { status: string; note: string }) {
  return {
    subject: `Update on your refund request`,
    text: `Your refund request is now: ${o.status}.\n\n${o.note}`,
    html: shell("Update on your refund request", p(`Status: <b>${escapeHtml(o.status)}</b>`) + (o.note ? p(escapeHtml(o.note).replace(/\n/g, "<br>")) : "")),
  };
}

export function customMail(subject: string, body: string) {
  return {
    subject,
    text: body,
    html: shell(subject, body.split(/\n{2,}/).map((para) => p(escapeHtml(para).replace(/\n/g, "<br>"))).join("")),
  };
}
