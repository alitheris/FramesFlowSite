import "server-only";
import { NextResponse } from "next/server";
import { hostFromHeaders, isAdminHost, ownHosts } from "./config";

export const noStore = { "Cache-Control": "no-store" };

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: noStore });

export function requestHost(req: Request): string {
  return hostFromHeaders((n) => req.headers.get(n), req.url);
}

export const onAdminHost = (req: Request) => isAdminHost(requestHost(req));

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 64) || "local";
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

/** Rejects cross-site state-changing requests. Cookies are SameSite=Lax too, this is a second layer. */
export function crossSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    // Same origin as the request, or one of our own two sites. Any other website is cross-site.
    const host = new URL(origin).host.toLowerCase();
    return host !== requestHost(req).toLowerCase() && !ownHosts().includes(host);
  } catch {
    return true;
  }
}

export const forbidden = () => json({ error: "This request came from another site and was blocked." }, 403);
export const unauthorized = () => json({ error: "Sign in to continue." }, 401);
export const tooMany = () => json({ error: "Too many attempts. Wait a minute and try again." }, 429);

export function str(v: unknown, max = 500): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function num(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}
