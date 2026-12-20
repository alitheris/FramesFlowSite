import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { all, get, run } from "./db";
import { hostFromHeaders, isAdminEmail, isAdminHost, SITE } from "./config";
import { DAY, hmac, isEmail, MIN, now, randomDigits, randomToken, safeEqual, sha256, uid } from "./util";
import { otpMail, sendMail } from "./mail";
import type { PlanId } from "./plans";

export const COOKIE = "ff_session";
const SESSION_DAYS = 30;

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: "user" | "admin";
  created_at: number;
  last_login_at: number | null;
  login_count: number;
  plan_id: PlanId | null;
  plan_until: number | null;
  rev_window_start: number | null;
  rev_used: number;
  blocked: number;
  marketing_ok: number;
  sample_used: number;
}

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set (16+ characters) in production.");
  return "dev-only-secret-change-me";
}

export function safeNext(n: string | null | undefined): string {
  if (!n || !n.startsWith("/") || n.startsWith("//") || n.includes("\\")) return "/dashboard";
  return n;
}

/* ------------------------------ Sessions ------------------------------ */

export async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 64) || null;
  await run("INSERT INTO sessions (id, user_id, expires_at, created_at, ua, ip) VALUES (?,?,?,?,?,?)", [
    sha256(token),
    userId,
    now() + SESSION_DAYS * DAY,
    now(),
    (h.get("user-agent") || "").slice(0, 200),
    ip,
  ]);
  await run("UPDATE users SET login_count = login_count + 1, last_login_at = ? WHERE id = ?", [now(), userId]);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await run("DELETE FROM sessions WHERE id = ?", [sha256(t)]);
  jar.delete(COOKIE);
}

export async function getUser(): Promise<User | null> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (!t) return null;
  const u = await get<User & { expires_at: number }>(
    "SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?",
    [sha256(t)],
  );
  if (!u || u.expires_at < now() || u.blocked) return null;
  // The role comes from ADMIN_EMAILS on every request, never from what was stored at the last sign-in.
  return { ...u, role: isAdminEmail(u.email) ? "admin" : "user" };
}

export async function requireUser(next = "/dashboard"): Promise<User> {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (u.role !== "admin") redirect("/denied");
  return u;
}

/** For route handlers: returns the admin or null. */
export async function adminOrNull(): Promise<User | null> {
  const u = await getUser();
  return u && u.role === "admin" ? u : null;
}

/* ------------------------------ Users ------------------------------ */

export async function upsertUser(email: string, name?: string | null, avatar?: string | null): Promise<User | null> {
  const e = email.trim().toLowerCase();
  if (!isEmail(e)) return null;
  const admin = isAdminEmail(e);
  const existing = await get<User>("SELECT * FROM users WHERE email = ?", [e]);
  if (existing) {
    if (existing.blocked) return null;
    // An address that left ADMIN_EMAILS is demoted here as well as in getUser.
    await run("UPDATE users SET name = COALESCE(name, ?), avatar = COALESCE(?, avatar), role = ? WHERE id = ?", [name ?? null, avatar ?? null, admin ? "admin" : "user", existing.id]);
    return (await get<User>("SELECT * FROM users WHERE id = ?", [existing.id])) as User;
  }
  const id = uid("usr");
  await run("INSERT INTO users (id, email, name, avatar, role, created_at) VALUES (?,?,?,?,?,?)", [id, e, name ?? null, avatar ?? null, admin ? "admin" : "user", now()]);
  return (await get<User>("SELECT * FROM users WHERE id = ?", [id])) as User;
}

/* ------------------------------ Email codes ------------------------------ */

export type OtpResult = { ok: true; devCode?: string } | { ok: false; error: string };

export async function requestOtp(emailIn: string, ip: string, adminOnly: boolean): Promise<OtpResult> {
  const email = emailIn.trim().toLowerCase();
  if (!isEmail(email)) return { ok: false, error: "Enter a valid email address, for example name@example.com." };
  const recent = await get<{ n: number }>("SELECT COUNT(*) AS n FROM otps WHERE email = ? AND created_at > ?", [email, now() - 15 * MIN]);
  if ((recent?.n ?? 0) >= 4) return { ok: false, error: "Too many codes requested. Wait 15 minutes and try again." };

  // On the admin host only addresses in ADMIN_EMAILS receive a code. The answer is the same for every address,
  // so it never reveals which ones are on the list.
  if (adminOnly && !isAdminEmail(email)) return { ok: true };
  const existing = await get<{ blocked: number }>("SELECT blocked FROM users WHERE email = ?", [email]);
  if (existing?.blocked) return { ok: true };

  const code = randomDigits(6);
  await run("INSERT INTO otps (email, code_hash, expires_at, created_at) VALUES (?,?,?,?)", [email, hmac(secret(), `${email}:${code}`), now() + 10 * MIN, now()]);
  const mail = otpMail(code);
  const r = await sendMail({ to: email, subject: mail.subject, text: mail.text, html: mail.html, kind: "otp" });
  if (!r.ok) return { ok: false, error: "We could not send the email. Try again in a minute or use Google sign-in." };
  void ip;
  // Local development only: with no mail credentials and outside production, hand the code back so the
  // login form can show it. In production NODE_ENV is "production", so this never runs.
  const devCode = process.env.NODE_ENV !== "production" && !process.env.SMTP_USER ? code : undefined;
  return { ok: true, devCode };
}

export async function verifyOtp(emailIn: string, codeIn: string): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const email = emailIn.trim().toLowerCase();
  const code = codeIn.replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "The code has 6 digits. Check your email and enter all 6." };
  const row = await get<{ id: number; code_hash: string; attempts: number }>(
    "SELECT id, code_hash, attempts FROM otps WHERE email = ? AND used = 0 AND expires_at > ? ORDER BY id DESC LIMIT 1",
    [email, now()],
  );
  if (!row) return { ok: false, error: "That code has expired. Request a new one." };
  if (row.attempts >= 5) return { ok: false, error: "Too many wrong attempts. Request a new code." };
  await run("UPDATE otps SET attempts = attempts + 1 WHERE id = ?", [row.id]);
  if (!safeEqual(row.code_hash, hmac(secret(), `${email}:${code}`))) return { ok: false, error: "That code is not right. Check the latest email and try again." };
  await run("UPDATE otps SET used = 1 WHERE email = ?", [email]);
  const user = await upsertUser(email);
  if (!user) return { ok: false, error: "This account cannot sign in. Contact support." };
  return { ok: true, user };
}

/* ------------------------------ Google OAuth ------------------------------ */

export function googleConfigured(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = hostFromHeaders((n) => h.get(n)) || "localhost:3000";
  if (process.env.NODE_ENV !== "production") return `http://${host}`;
  return isAdminHost(host) ? SITE.adminUrl : SITE.url;
}

export function googleAuthUrl(origin: string, state: string, challenge: string): string {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

export async function googleProfile(origin: string, code: string, verifier: string): Promise<{ email: string; name: string | null; picture: string | null } | null> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: `${origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!tokenRes.ok) return null;
  const tok = (await tokenRes.json()) as { access_token?: string };
  if (!tok.access_token) return null;
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${tok.access_token}` } });
  if (!infoRes.ok) return null;
  const info = (await infoRes.json()) as { email?: string; email_verified?: boolean; name?: string; picture?: string };
  if (!info.email || !info.email_verified) return null;
  return { email: info.email, name: info.name ?? null, picture: info.picture ?? null };
}

export async function activeUserCount(): Promise<number> {
  const r = await all<{ n: number }>("SELECT COUNT(*) AS n FROM users");
  return r[0]?.n ?? 0;
}
