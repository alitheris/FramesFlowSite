import { endPendingPurchase, fulfilCheckoutSession } from "@/lib/payments";
import { Stripe, stripeWebhookSecret } from "@/lib/stripe";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Stripe calls this after a Checkout Session changes. Events to send to this endpoint:
 *   checkout.session.completed, checkout.session.async_payment_succeeded,
 *   checkout.session.async_payment_failed, checkout.session.expired
 * Credits are added here, not on the return page, so a customer who closes the tab still gets them.
 */
export async function POST(req: Request) {
  const secret = stripeWebhookSecret();
  if (!secret) return json({ error: "Webhook is not configured." }, 503);
  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing signature." }, 400);

  // The signature covers the exact bytes Stripe sent, so read the body as text and do not re-serialise it.
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = await Stripe.webhooks.constructEventAsync(raw, signature, secret, undefined, Stripe.createSubtleCryptoProvider());
  } catch {
    return json({ error: "Bad signature." }, 400);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await fulfilCheckoutSession(event.data.object as Stripe.Checkout.Session);
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const s = event.data.object as Stripe.Checkout.Session;
        const id = s.metadata?.purchase_id || s.client_reference_id;
        if (id) await endPendingPurchase(id, event.type === "checkout.session.expired" ? "cancelled" : "failed");
        break;
      }
      default:
        break;
    }
  } catch (e) {
    // A non-2xx answer makes Stripe retry the event, which is what we want after a database error.
    console.error(`[stripe] webhook ${event.type} failed:`, e instanceof Error ? e.message : e);
    return json({ error: "Could not process the event." }, 500);
  }
  return json({ received: true });
}
