import "server-only";
import Stripe from "stripe";

/**
 * Tags every Checkout Session so this checkout flow can be told apart in the Stripe Dashboard.
 * The suffix is eight random letters generated once. Do not change it between releases.
 */
export const INTEGRATION_ID = "framesflow-checkout-fdlmvgpl";

/** Stripe refuses card charges below this amount in USD. */
export const STRIPE_MIN_CENTS = 50;

let client: Stripe | null = null;

export function stripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY?.trim();
}

export function stripeWebhookSecret(): string {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
}

/** "test" for sandbox and test keys, "live" for anything else, null when no key is set. */
export function stripeMode(): "test" | "live" | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || "";
  if (!key) return null;
  return /^(sk|rk)_test_/.test(key) ? "test" : "live";
}

/** One client per server process. The key is read from the environment and never logged. */
export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY?.trim();
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
    client = new Stripe(key, {
      // Workers have no Node http module, so requests go through fetch everywhere.
      httpClient: Stripe.createFetchHttpClient(),
      maxNetworkRetries: 2,
      timeout: 20_000,
      appInfo: { name: "FramesFlow checkout" },
    });
  }
  return client;
}

export { Stripe };
