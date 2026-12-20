import "server-only";
import { all, get, run } from "./db";
import { addLedger } from "./credits";
import { fmtDate, now } from "./util";
import { PLAN_BY_ID, type PlanId } from "./plans";
import { postBot } from "./chat";

export interface Coupon {
  code: string;
  kind: "percent" | "fixed" | "sample";
  value: number;
  plans: string | null;
  max_uses: number | null;
  used: number;
  per_user: number;
  starts_at: number | null;
  expires_at: number | null;
  active: number;
  note: string | null;
  created_at: number;
}

export const normCode = (s: string) => s.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);

export function couponPlans(c: Coupon): PlanId[] | null {
  if (!c.plans) return null;
  try {
    const arr = JSON.parse(c.plans) as string[];
    return arr.filter((p) => p in PLAN_BY_ID) as PlanId[];
  } catch {
    return null;
  }
}

export function couponLabel(c: Coupon): string {
  if (c.kind === "percent") return `${c.value}% off`;
  if (c.kind === "fixed") return `$${(c.value / 100).toFixed(2)} off`;
  return `${c.value} free credit${c.value === 1 ? "" : "s"}`;
}

async function checkBasics(code: string, userId: string): Promise<{ ok: true; c: Coupon } | { ok: false; error: string }> {
  const c = await get<Coupon>("SELECT * FROM coupons WHERE code = ?", [normCode(code)]);
  if (!c || !c.active) return { ok: false, error: "That code is not valid. Check the spelling, or ask for a new code." };
  const t = now();
  if (c.starts_at && c.starts_at > t) return { ok: false, error: `This code starts on ${fmtDate(c.starts_at)}.` };
  if (c.expires_at && c.expires_at < t) return { ok: false, error: `This code expired on ${fmtDate(c.expires_at)}.` };
  if (c.max_uses !== null && c.used >= c.max_uses) return { ok: false, error: "This code has reached its usage limit." };
  const mine = await get<{ n: number }>("SELECT COUNT(*) AS n FROM coupon_uses WHERE code = ? AND user_id = ?", [c.code, userId]);
  if ((mine?.n ?? 0) >= c.per_user) return { ok: false, error: "You have already used this code." };
  return { ok: true, c };
}

export interface CouponPreview {
  code: string;
  kind: Coupon["kind"];
  value: number;
  plans: PlanId[] | null;
  label: string;
}

/** Public preview used by the pricing page. It checks status, dates and the global limit, not per-user use. */
export async function previewCoupon(code: string): Promise<{ ok: true; coupon: CouponPreview } | { ok: false; error: string }> {
  const c = await get<Coupon>("SELECT * FROM coupons WHERE code = ?", [normCode(code)]);
  if (!c || !c.active) return { ok: false, error: "That code is not valid. Check the spelling, or ask for a new code." };
  const t = now();
  if (c.starts_at && c.starts_at > t) return { ok: false, error: `This code starts on ${fmtDate(c.starts_at)}.` };
  if (c.expires_at && c.expires_at < t) return { ok: false, error: `This code expired on ${fmtDate(c.expires_at)}.` };
  if (c.max_uses !== null && c.used >= c.max_uses) return { ok: false, error: "This code has reached its usage limit." };
  return { ok: true, coupon: { code: c.code, kind: c.kind, value: c.value, plans: couponPlans(c), label: couponLabel(c) } };
}

export type CouponCheck =
  | { ok: true; coupon: Coupon; discountCents: number; message: string }
  | { ok: false; error: string };

/** Check a percent or fixed coupon against a plan price. */
export async function validateForPlan(code: string, userId: string, planId: PlanId, listCents: number): Promise<CouponCheck> {
  const r = await checkBasics(code, userId);
  if (!r.ok) return r;
  const c = r.c;
  if (c.kind === "sample") return { ok: false, error: "This is a free sample code. Redeem it from your dashboard to add the credit to your account." };
  const plans = couponPlans(c);
  if (plans && !plans.includes(planId)) return { ok: false, error: `This code does not apply to the ${PLAN_BY_ID[planId].name} plan. It works on: ${plans.map((p) => PLAN_BY_ID[p].name).join(", ")}.` };
  const discountCents = c.kind === "percent" ? Math.round((listCents * c.value) / 100) : Math.min(listCents, c.value);
  return { ok: true, coupon: c, discountCents, message: `${couponLabel(c)} applied.` };
}

/** Redeem a free-credit coupon. Adds credits right away. */
export async function redeemSample(code: string, userId: string): Promise<{ ok: true; credits: number; message: string } | { ok: false; error: string }> {
  const r = await checkBasics(code, userId);
  if (!r.ok) return r;
  const c = r.c;
  if (c.kind !== "sample") return { ok: false, error: "This code is a discount. Enter it on the pricing page when you choose a plan." };
  // Atomic usage claim so two people cannot both take the last use.
  const claim = await run("UPDATE coupons SET used = used + 1 WHERE code = ? AND (max_uses IS NULL OR used < max_uses)", [c.code]);
  if (claim.changes === 0) return { ok: false, error: "This code has reached its usage limit." };
  await run("INSERT INTO coupon_uses (code, user_id, created_at) VALUES (?,?,?)", [c.code, userId, now()]);
  await run("UPDATE users SET sample_used = sample_used + 1 WHERE id = ?", [userId]);
  await addLedger(userId, c.value, "sample", c.code, `Coupon ${c.code}`);
  const message =
    c.value === 1
      ? "You have unblocked 1 minute of free sample video. Start an order from your dashboard to use it."
      : `You have unblocked ${c.value} free credits. Start an order from your dashboard to use them.`;
  await postBot(userId, message, "notice");
  return { ok: true, credits: c.value, message };
}

export async function listCoupons(): Promise<Coupon[]> {
  return all<Coupon>("SELECT * FROM coupons ORDER BY created_at DESC");
}
