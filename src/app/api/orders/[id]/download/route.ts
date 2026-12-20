import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getOrderFor, resolveVideoLink } from "@/lib/orders";
import { requestOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const origin = await requestOrigin();
  const u = await getUser();
  if (!u) return NextResponse.redirect(new URL("/login", origin));
  const { id } = await ctx.params;
  const o = await getOrderFor(u.id, id);
  if (!o || o.status === "cancelled") return NextResponse.redirect(new URL("/dashboard", origin));
  if (!o.video_url || o.video_purged_at) return NextResponse.redirect(new URL(`/orders/${o.code}`, origin));
  const link = resolveVideoLink(o.video_url);
  return NextResponse.redirect(link.download, { status: 302, headers: { "Cache-Control": "no-store" } });
}
