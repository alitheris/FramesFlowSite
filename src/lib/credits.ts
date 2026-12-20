import "server-only";
import { get, run } from "./db";
import { now } from "./util";

export type LedgerKind = "purchase" | "sample" | "game" | "order_hold" | "order_release" | "order_charge" | "admin" | "refund";

export async function balance(userId: string): Promise<number> {
  const r = await get<{ s: number | null }>("SELECT SUM(delta) AS s FROM ledger WHERE user_id = ?", [userId]);
  return Number(r?.s ?? 0);
}

/**
 * True once an account has paid for any plan. Videos made with free credits only (a sample coupon or the
 * game) carry the Made with FramesFlow badge. A plan that has lapsed still counts: the customer paid.
 */
export async function hasPaidPlan(userId: string): Promise<boolean> {
  const r = await get<{ n: number }>("SELECT COUNT(*) AS n FROM purchases WHERE user_id = ? AND status = 'paid' AND amount_cents > 0", [userId]);
  return (r?.n ?? 0) > 0;
}

export async function addLedger(userId: string, delta: number, kind: LedgerKind, ref: string | null, note: string | null): Promise<void> {
  if (!Number.isInteger(delta) || delta === 0) return;
  await run("INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", [userId, delta, kind, ref, note, now()]);
}

export const LEDGER_LABEL: Record<string, string> = {
  purchase: "Plan purchase",
  sample: "Free sample coupon",
  game: "Reel Runner game",
  order_hold: "Credits held for an order",
  order_release: "Hold released",
  order_charge: "Video delivered",
  admin: "Adjustment by support",
  refund: "Refund",
};
