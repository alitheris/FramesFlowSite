import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSession, googleProfile, requestOrigin, safeNext, upsertUser } from "@/lib/auth";
import { onAdminHost } from "@/lib/http";
import { safeEqual } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = await requestOrigin();
  const fail = (code: string) => {
    const r = NextResponse.redirect(new URL(`/login?error=${code}`, origin));
    r.cookies.delete({ name: "ff_oauth", path: "/api/auth/google" });
    return r;
  };
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error") || !code || !state) return fail("google_cancel");

  const jar = await cookies();
  let saved: { state: string; verifier: string; next: string } | null = null;
  try {
    saved = JSON.parse(jar.get("ff_oauth")?.value || "null");
  } catch {
    saved = null;
  }
  if (!saved || !safeEqual(saved.state, state)) return fail("google_state");

  const profile = await googleProfile(origin, code, saved.verifier);
  if (!profile) return fail("google_failed");
  const user = await upsertUser(profile.email, profile.name, profile.picture);
  if (!user) return fail("blocked");
  if (onAdminHost(req) && user.role !== "admin") return fail("not_admin");

  await createSession(user.id);
  const res = NextResponse.redirect(new URL(onAdminHost(req) ? "/" : safeNext(saved.next), origin));
  res.cookies.delete({ name: "ff_oauth", path: "/api/auth/google" });
  return res;
}
