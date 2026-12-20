import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { balance } from "@/lib/credits";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await getUser();
  if (!u) return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(
    { user: { email: u.email, name: u.name, credits: await balance(u.id), role: u.role } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
