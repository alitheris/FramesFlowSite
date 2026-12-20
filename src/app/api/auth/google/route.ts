import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { googleAuthUrl, googleConfigured, requestOrigin, safeNext } from "@/lib/auth";
import { randomToken } from "@/lib/util";

export const dynamic = "force-dynamic";

const b64url = (b: Buffer) => b.toString("base64url");

export async function GET(req: Request) {
  const origin = await requestOrigin();
  if (!googleConfigured()) return NextResponse.redirect(new URL("/login?error=google_off", origin));
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const state = randomToken(16);
  const verifier = randomToken(32);
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const res = NextResponse.redirect(googleAuthUrl(origin, state, challenge));
  res.cookies.set("ff_oauth", JSON.stringify({ state, verifier, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 600,
  });
  return res;
}
