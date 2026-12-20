import "server-only";
import { all, get, getSetting, run, tx } from "./db";
import { INTEGRATION_ID, STRIPE_MIN_CENTS, Stripe, getStripe, stripeConfigured } from "./stripe";
import type { User } from "./auth";
import { validateForPlan } from "./coupons";
import { postBot } from "./chat";
import { discordPost } from "./discord";
import { DAY, now, uid } from "./util";
import { PLANS, PLAN_ACTIVE_DAYS, PLAN_BY_ID, quotePlan, usd, type PlanId } from "./plans";
import { SITE } from "./config";

export interface Purchase {
  id: string;
  user_id: string;
  plan_id: PlanId;
  credits: number;
  amount_cents: number;
  list_cents: number;
  coupon: string | null;
  provider: "stripe" | "manual" | "free";
  provider_ref: string | null;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  created_at: number;
  paid_at: number | null;
  payer_note: string | null;
}

export function paymentProvider(): "stripe" | "manual" {
  return stripeConfigured() ? "stripe" : "manual";
}

export async function priceCheckout(user: User, planId: PlanId, ultraCredits: number | undefined, couponCode: string | undefined) {
  const q = quotePlan(planId, ultraCredits);
  if (!q) return { ok: false as const, error: "Choose a plan and, for Creator Ultra, a credit amount between 100 and 4,000 in steps of 100." };
  const listCents = q.priceUsd * 100;
  let discountCents = 0;
  let coupon: string | null = null;
  let couponMessage = "";
  if (couponCode && couponCode.trim()) {
    const c = await validateForPlan(couponCode, user.id, planId, listCents);
    if (!c.ok) return { ok: false as const, error: c.error, field: "coupon" as const };
    discountCents = c.discountCents;
    coupon = c.coupon.code;
    couponMessage = c.message;
  }
  return { ok: true as const, quote: q, listCents, discountCents, totalCents: Math.max(0, listCents - discountCents), coupon, couponMessage };
}

export async function createPurchase(user: User, planId: PlanId, ultraCredits: number | undefined, couponCode: string | undefined) {
  const p = await priceCheckout(user, planId, ultraCredits, couponCode);
  if (!p.ok) return p;
  const id = uid("pur");
  const provider: Purchase["provider"] = p.totalCents === 0 ? "free" : paymentProvider();
  if (provider === "stripe" && p.totalCents < STRIPE_MIN_CENTS) {
    return { ok: false as const, error: `Card payments need a total of at least ${usd(STRIPE_MIN_CENTS / 100, 2)}. Pick another plan or remove the code.` };
  }
  await run(
    "INSERT INTO purchases (id, user_id, plan_id, credits, amount_cents, list_cents, coupon, provider, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
    [id, user.id, planId, p.quote.credits, p.totalCents, p.listCents, p.coupon, provider, "pending", now()],
  );
  if (provider === "free") {
    await markPaid(id, "free");
    return { ok: true as const, id, redirect: `/checkout/${id}?done=1` };
  }
  if (provider === "stripe") {
    const url = await stripeSession(user, id, p.quote.credits, p.totalCents, planId);
    if (!url) {
      await run("UPDATE purchases SET status = 'failed' WHERE id = ? AND status = 'pending'", [id]);
      return { ok: false as const, error: "The payment page could not open. Try again in a moment." };
    }
    return { ok: true as const, id, redirect: url };
  }
  void discordPost({
    title: `Payment started: ${PLAN_BY_ID[planId].name}`,
    description: `${user.email} chose ${PLAN_BY_ID[planId].name}, ${p.quote.credits} credits, ${usd(p.totalCents / 100, 2)}${p.coupon ? ` with code ${p.coupon}` : ""}. Waiting for payment.`,
    color: 0x8a9a6a,
  });
  return { ok: true as const, id, redirect: `/checkout/${id}` };
}

/* --------------------------------- Stripe --------------------------------- */

/** Opens a hosted Checkout page for one purchase and returns its address. Null when Stripe refuses. */
async function stripeSession(user: User, purchaseId: string, credits: number, totalCents: number, planId: PlanId): Promise<string | null> {
  const plan = PLAN_BY_ID[planId];
  try {
    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        integration_identifier: INTEGRATION_ID,
        success_url: `${SITE.url}/checkout/${purchaseId}?done=1`,
        cancel_url: `${SITE.url}/pricing`,
        client_reference_id: purchaseId,
        customer_email: user.email,
        // One hour is enough to pay. A session nobody finishes expires and the purchase is cancelled by the webhook.
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        metadata: { purchase_id: purchaseId },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: totalCents,
              product_data: { name: `FramesFlow ${plan.name}: ${credits} credits` },
            },
          },
        ],
        payment_intent_data: {
          description: `FramesFlow ${plan.name}, ${credits} credits (${purchaseId})`,
          metadata: { purchase_id: purchaseId },
        },
      },
      // A retry of the same purchase returns the same session instead of opening a second one.
      { idempotencyKey: `checkout_${purchaseId}` },
    );
    await run("UPDATE purchases SET provider_ref = ? WHERE id = ?", [session.id, purchaseId]);
    return session.url;
  } catch (e) {
    console.error("[stripe] could not create a Checkout Session:", e instanceof Error ? e.message : e);
    return null;
  }
}

export type FulfilResult = "paid" | "waiting" | "mismatch" | "ignored";

/**
 * Turns a finished Checkout Session into credits. Used by the webhook and by the return page, so a
 * payment is credited once however it arrives: markPaid only acts on a purchase that is still pending.
 */
export async function fulfilCheckoutSession(session: Stripe.Checkout.Session): Promise<FulfilResult> {
  const purchaseId = session.metadata?.purchase_id || session.client_reference_id;
  if (!purchaseId) return "ignored";
  // Delayed payment methods report a completed session while the money is still on its way.
  if (session.payment_status === "unpaid") return "waiting";
  const p = await get<Purchase>("SELECT * FROM purchases WHERE id = ?", [purchaseId]);
  if (!p) return "ignored";
  if (session.amount_total !== p.amount_cents || session.currency !== "usd") {
    console.error(`[stripe] amount mismatch on ${purchaseId}: session ${session.amount_total} ${session.currency}, purchase ${p.amount_cents} usd`);
    void discordPost({
      title: "Payment needs a look",
      description: `Stripe session ${session.id} was paid but its amount does not match purchase ${purchaseId}. No credits were added.`,
      color: 0xd9534f,
    });
    return "mismatch";
  }
  await markPaid(purchaseId, session.id);
  return "paid";
}

/** Closes a pending purchase whose Stripe session expired or whose delayed payment failed. */
export async function endPendingPurchase(purchaseId: string, status: "cancelled" | "failed"): Promise<boolean> {
  const r = await run("UPDATE purchases SET status = ? WHERE id = ? AND status = 'pending'", [status, purchaseId]);
  return r.changes > 0;
}

export type StripeState = { kind: "open"; url: string } | { kind: "paid" } | { kind: "waiting" } | { kind: "ended" } | { kind: "unknown" };

/**
 * Asks Stripe what happened to a pending purchase. This covers a webhook that is late or missing
 * (a customer who comes back to the checkout page still gets their credits) and lets someone who left
 * the payment page return to it.
 */
export async function syncStripePurchase(p: Purchase): Promise<StripeState> {
  if (p.provider !== "stripe" || p.status !== "pending" || !p.provider_ref) return { kind: "unknown" };
  try {
    const session = await getStripe().checkout.sessions.retrieve(p.provider_ref);
    if (session.status === "complete") {
      const r = await fulfilCheckoutSession(session);
      return r === "paid" ? { kind: "paid" } : { kind: "waiting" };
    }
    if (session.status === "expired") {
      await endPendingPurchase(p.id, "cancelled");
      return { kind: "ended" };
    }
    return session.url ? { kind: "open", url: session.url } : { kind: "unknown" };
  } catch (e) {
    console.error("[stripe] could not read the Checkout Session:", e instanceof Error ? e.message : e);
    return { kind: "unknown" };
  }
}

/* ----------------------------- Marking paid ----------------------------- */

export async function markPaid(purchaseId: string, providerRef: string | null): Promise<boolean> {
  const claim = await run("UPDATE purchases SET status = 'paid', paid_at = ?, provider_ref = COALESCE(?, provider_ref) WHERE id = ? AND status = 'pending'", [now(), providerRef, purchaseId]);
  if (claim.changes === 0) return false;
  const p = (await get<Purchase>("SELECT * FROM purchases WHERE id = ?", [purchaseId])) as Purchase;
  const u = await get<User>("SELECT * FROM users WHERE id = ?", [p.user_id]);
  if (!u) return true;

  // Keep the higher tier if the user already has an active, higher plan.
  const rank = (id: string | null) => PLANS.findIndex((x) => x.id === id);
  const active = u.plan_until && u.plan_until > now();
  const keepOld = active && rank(u.plan_id) > rank(p.plan_id);
  const base = active ? (u.plan_until as number) : now();
  const stmts: Array<{ sql: string; args: any[] }> = [
    { sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [p.user_id, p.credits, "purchase", p.id, `${PLAN_BY_ID[p.plan_id].name}: ${p.credits} credits`, now()] },
    { sql: "UPDATE users SET plan_id = ?, plan_until = ? WHERE id = ?", args: [keepOld ? u.plan_id : p.plan_id, base + PLAN_ACTIVE_DAYS * DAY, p.user_id] },
  ];
  if (p.coupon) {
    stmts.push({ sql: "UPDATE coupons SET used = used + 1 WHERE code = ?", args: [p.coupon] });
    stmts.push({ sql: "INSERT INTO coupon_uses (code, user_id, purchase_id, created_at) VALUES (?,?,?,?)", args: [p.coupon, p.user_id, p.id, now()] });
  }
  await tx(stmts);
  await postBot(p.user_id, `Payment received. ${p.credits} credits were added to your account on the ${PLAN_BY_ID[p.plan_id].name} plan. Say "I want to make a video" to start.`, "notice");
  void discordPost({
    title: `Payment received: ${PLAN_BY_ID[p.plan_id].name}`,
    description: `${u.email} paid ${usd(p.amount_cents / 100, 2)} for ${p.credits} credits${p.coupon ? ` using code ${p.coupon}` : ""}.`,
    color: 0x4caf50,
  });
  return true;
}

export async function paymentInstructions(): Promise<string> {
  return (await getSetting("payment_mode_note")).trim();
}

export async function listPurchases(limit = 200): Promise<Array<Purchase & { email: string }>> {
  return all("SELECT p.*, u.email FROM purchases p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT ?", [limit]);
}
