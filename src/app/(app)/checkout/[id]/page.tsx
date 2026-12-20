import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { PaidButton } from "@/components/PaidButton";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { AutoRefresh } from "@/components/AutoRefresh";
import { paymentInstructions, syncStripePurchase, type Purchase, type StripeState } from "@/lib/payments";
import { PLAN_BY_ID, usd } from "@/lib/plans";
import { pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/config";

export const metadata = pageMeta({ title: "Checkout", description: "Finish your FramesFlow payment.", path: "/checkout", noindex: true });
export const dynamic = "force-dynamic";

export default async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/checkout/${id}`);
  let p = await get<Purchase>("SELECT * FROM purchases WHERE id = ? AND user_id = ?", [id, user.id]);
  if (!p) notFound();
  // A card payment is credited by the webhook. Asking Stripe here as well covers a late webhook and
  // lets someone who left the payment page go back to it.
  let stripeState: StripeState = { kind: "unknown" };
  if (p.status === "pending" && p.provider === "stripe") {
    stripeState = await syncStripePurchase(p);
    if (stripeState.kind === "paid" || stripeState.kind === "ended") {
      p = (await get<Purchase>("SELECT * FROM purchases WHERE id = ? AND user_id = ?", [id, user.id])) ?? p;
    }
  }
  const plan = PLAN_BY_ID[p.plan_id];
  const instructions = await paymentInstructions();

  return (
    <div className="app-wrap" style={{ maxWidth: "calc(720px + var(--gutter) * 2)" }}>
      <div>
        <p className="eyebrow">Checkout</p>
        <h1 style={{ fontSize: "clamp(1.6rem, 1.3rem + 1vw, 2.2rem)", marginTop: 8 }}>
          {plan.name}: {p.credits} credits
        </h1>
      </div>

      <section className="panel" aria-label="Order summary">
        <dl className="kv">
          <dt>Plan</dt>
          <dd>{plan.name}</dd>
          <dt>Credits</dt>
          <dd className="num">{p.credits}</dd>
          <dt>List price</dt>
          <dd className="num">{usd(p.list_cents / 100, 2)}</dd>
          {p.coupon ? (
            <>
              <dt>Code</dt>
              <dd>
                {p.coupon} (saves {usd((p.list_cents - p.amount_cents) / 100, 2)})
              </dd>
            </>
          ) : null}
          <dt>Total</dt>
          <dd className="num">
            <strong>{usd(p.amount_cents / 100, 2)}</strong>
          </dd>
        </dl>
      </section>

      {p.status === "paid" ? (
        <section className="panel form-ok" role="status">
          <h2>Payment received</h2>
          <p>
            {p.credits} credits were added to your account and your {plan.name} plan is active. Start your first video now.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <ButtonLink href="/order">Start a video</ButtonLink>
            <ButtonLink href="/dashboard" variant="line">
              Dashboard
            </ButtonLink>
          </div>
        </section>
      ) : p.status === "pending" && p.provider === "stripe" && stripeState.kind === "open" ? (
        <section className="panel" aria-labelledby="pay-h">
          <h2 id="pay-h">Finish your payment</h2>
          <p style={{ color: "var(--muted)" }}>Your card payment is not complete yet. The secure payment page stays open for one hour from the moment you chose this plan.</p>
          <div>
            <a className="btn btn-lime" href={stripeState.url}>
              <span className="btn-label">Continue to payment</span>
            </a>
          </div>
        </section>
      ) : p.status === "pending" && p.provider === "stripe" ? (
        <section className="panel" role="status">
          <h2>Waiting for confirmation</h2>
          <p style={{ color: "var(--muted)" }}>
            If you just paid, your credits arrive within a minute and this page updates by itself. If you did not finish paying, <Link href="/pricing" className="link">choose the plan again</Link>.
          </p>
          <AutoRefresh />
        </section>
      ) : p.status === "pending" ? (
        <section className="panel" aria-labelledby="pay-h">
          <h2 id="pay-h">How to pay</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>{instructions || `Card checkout is not switched on yet. Write to ${SITE.contactEmail} with this purchase and we will send payment details. After you pay, press the button below so we can match your payment.`}</p>
          <PaidButton purchaseId={p.id} />
          {p.payer_note ? <p className="hint">You told us you paid. We are checking and will add your credits as soon as it clears.</p> : null}
        </section>
      ) : (
        <section className="panel">
          <h2>This purchase is {p.status}</h2>
          <p style={{ color: "var(--muted)" }}>
            {p.status === "cancelled" || p.status === "failed" ? (
              <>
                Nothing was added to your account for it. <Link href="/pricing" className="link">Choose the plan again</Link> to start a new payment. If you were charged, <Link href="/contact" className="link">contact us</Link> and we will sort it out.
              </>
            ) : (
              <>
                Need help? <Link href="/contact" className="link">Contact us</Link>.
              </>
            )}
          </p>
        </section>
      )}
    </div>
  );
}
