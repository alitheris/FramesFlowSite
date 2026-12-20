import "server-only";

/**
 * Runs work after the response has gone out, such as posting to Discord or sending an email.
 *
 * On Cloudflare Workers a promise that nobody awaits is cut off when the response is sent, so a plain
 * `void promise` never finishes. The Worker's `waitUntil` keeps the request alive until the work is done.
 * OpenNext exposes that context through this global; it does not exist on Node, where a plain promise
 * keeps running on its own.
 */
type WaitCtx = { waitUntil?: (p: Promise<unknown>) => void };

export function background(work: Promise<unknown>): void {
  const safe = work.catch((e) => console.error("[background]", e));
  const ctx = (globalThis as unknown as Record<symbol, { ctx?: WaitCtx } | undefined>)[Symbol.for("__cloudflare-context__")]?.ctx;
  if (ctx?.waitUntil) ctx.waitUntil(safe);
}
