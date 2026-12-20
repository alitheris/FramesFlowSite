import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const now = () => Date.now();
export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

export function uid(prefix = ""): string {
  const b = randomBytes(12);
  let s = "";
  for (const x of b) s += ALPHABET[x % ALPHABET.length];
  return prefix ? `${prefix}_${s}` : s;
}

/** Short order code shown to people, for example FF-7K2M9Q. */
export function orderCode(): string {
  const b = randomBytes(6);
  let s = "";
  for (const x of b) s += ALPHABET[x % ALPHABET.length].toUpperCase();
  return `FF-${s}`;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

export function hmac(secret: string, s: string): string {
  return createHmac("sha256", secret).update(s).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function randomDigits(n = 6): string {
  let s = "";
  const b = randomBytes(n * 2);
  for (let i = 0; i < n; i++) s += String(b[i] % 10);
  return s;
}

export function isEmail(s: string): boolean {
  return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

export function cleanUrl(s: string): string | null {
  const t = (s ?? "").trim();
  if (!t) return null;
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(t) ? t : `https://${t}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function clampStr(s: unknown, max: number): string {
  return String(s ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function fmtDuration(ms: number): string {
  const neg = ms < 0;
  let s = Math.floor(Math.abs(ms) / 1000);
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${neg ? "-" : ""}${p(h)}:${p(m)}:${p(s)}`;
}

export function fmtDate(ms: number, tz = "UTC"): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: tz }).format(new Date(ms)) + (tz === "UTC" ? " UTC" : "");
}

/** Tiny in-memory fixed-window rate limiter. Good enough for one server process. */
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const t = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < t) {
    buckets.set(key, { n: 1, reset: t + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < t) buckets.delete(k);
    return true;
  }
  b.n += 1;
  return b.n <= limit;
}
