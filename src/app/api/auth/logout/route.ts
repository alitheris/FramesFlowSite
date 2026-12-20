import { NextResponse } from "next/server";
import { destroySession, requestOrigin } from "@/lib/auth";
import { crossSite, forbidden } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (crossSite(req)) return forbidden();
  await destroySession();
  const origin = await requestOrigin();
  return NextResponse.redirect(new URL("/", origin), 303);
}
