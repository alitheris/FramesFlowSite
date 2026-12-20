import { KUKULABS_URL } from "./links";
import { CONTENT_DELETE_HOURS, VIDEO_KEEP_DAYS } from "./plans";

export const SITE = {
  name: "FramesFlow",
  domain: "framesflow.online",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://framesflow.online").replace(/\/$/, ""),
  adminUrl: (process.env.NEXT_PUBLIC_ADMIN_URL || "https://admin.framesflow.online").replace(/\/$/, ""),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "reach@framesflow.online",
  parent: "Alitheris",
  year: 2026,
  updated: "December 2026",
  updatedIso: "2026-12-17",
  tagline: "Faceless YouTube videos, edited and delivered in 6 hours",
  description:
    "FramesFlow is a done-for-you video production service for YouTube creators. Send a voiceover, get a finished long-form video in 6 hours. A person checks every video. Plans from $25.",
  kukulabsUrl: KUKULABS_URL,
} as const;

export const RETENTION_NOTICE = `Your voiceover link, notes, reference files and any script link are deleted ${CONTENT_DELETE_HOURS} hours after your video is delivered. The finished video stays on our server for ${VIDEO_KEEP_DAYS} days, then it is permanently deleted. Download your video before then.`;

export const WORK_HOURS_NOTE = "Delivery windows count from the moment you submit your order.";

/**
 * The hostname the visitor typed. Hosting platforms differ in which header carries it, so this reads
 * X-Forwarded-Host first, then Host, then the host inside the request URL.
 */
export function hostFromHeaders(get: (name: string) => string | null | undefined, url?: string): string {
  const forwarded = (get("x-forwarded-host") || "").split(",")[0].trim();
  if (forwarded) return forwarded;
  const host = (get("host") || "").trim();
  if (host) return host;
  try {
    return url ? new URL(url).host : "";
  } catch {
    return "";
  }
}

/** Hosts this deployment is meant to answer on, taken from the two site URLs in the environment. */
export function ownHosts(): string[] {
  const out: string[] = [];
  for (const u of [SITE.url, SITE.adminUrl]) {
    try {
      out.push(new URL(u).host.toLowerCase());
    } catch {}
  }
  return out;
}

export function isAdminHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.toLowerCase().split(":")[0];
  const extra = (process.env.ADMIN_HOSTS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return h.startsWith("admin.") || extra.includes(h);
}

/**
 * The only people who can use the admin console: the comma separated list in the ADMIN_EMAILS environment
 * variable (add it as a secret in the Cloudflare dashboard). Read on every request, so removing an address takes effect at once.
 * An empty or missing list means nobody has admin access.
 */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(/[,;\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export const isAdminEmail = (email: string | null | undefined): boolean => !!email && adminEmails().includes(email.trim().toLowerCase());

export const absUrl = (path: string) => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
