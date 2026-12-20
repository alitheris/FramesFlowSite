import "server-only";
import { all, get } from "./db";
import type { Order } from "./orders";
import type { Purchase } from "./payments";
import type { Coupon } from "./coupons";
import { DAY, HOUR, now } from "./util";

/** Read-only queries behind the admin console. Every number shown comes from these rows. */

export interface OrderRow extends Order {
  email: string;
  user_name: string | null;
}

export interface UserRow {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
  created_at: number;
  last_login_at: number | null;
  login_count: number;
  plan_id: string | null;
  plan_until: number | null;
  blocked: number;
  marketing_ok: number;
  notes: string | null;
  sample_used: number;
  rev_used: number;
  rev_window_start: number | null;
  credits: number;
  orders: number;
}

export interface Badges {
  activeOrders: number;
  overdue: number;
  pendingPayments: number;
  newRefunds: number;
  inbox: number;
}

const n = (v: unknown) => Number(v ?? 0);

export async function badges(): Promise<Badges> {
  const t = now();
  const [a, o, p, r, c] = await Promise.all([
    get<{ n: number }>("SELECT COUNT(*) AS n FROM orders WHERE status IN ('queued','working','revision')"),
    get<{ n: number }>("SELECT COUNT(*) AS n FROM orders WHERE status IN ('queued','working','revision') AND due_at < ?", [t]),
    get<{ n: number }>("SELECT COUNT(*) AS n FROM purchases WHERE status = 'pending' AND provider = 'manual'"),
    get<{ n: number }>("SELECT COUNT(*) AS n FROM refunds WHERE status = 'new'"),
    get<{ n: number }>("SELECT COUNT(*) AS n FROM contacts WHERE handled = 0"),
  ]);
  return { activeOrders: n(a?.n), overdue: n(o?.n), pendingPayments: n(p?.n), newRefunds: n(r?.n), inbox: n(c?.n) };
}

export interface DayPoint {
  day: string;
  orders: number;
  revenueCents: number;
}

/** One point per UTC day for the last `days` days, zero-filled. */
export async function daySeries(days = 14): Promise<DayPoint[]> {
  const since = now() - days * DAY;
  const [orders, revenue] = await Promise.all([
    all<{ d: string; n: number }>("SELECT strftime('%Y-%m-%d', created_at / 1000, 'unixepoch') AS d, COUNT(*) AS n FROM orders WHERE created_at >= ? GROUP BY d", [since]),
    all<{ d: string; c: number }>("SELECT strftime('%Y-%m-%d', paid_at / 1000, 'unixepoch') AS d, SUM(amount_cents) AS c FROM purchases WHERE status = 'paid' AND paid_at >= ? GROUP BY d", [since]),
  ]);
  const o = new Map(orders.map((r) => [r.d, n(r.n)]));
  const v = new Map(revenue.map((r) => [r.d, n(r.c)]));
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now() - i * DAY).toISOString().slice(0, 10);
    out.push({ day, orders: o.get(day) ?? 0, revenueCents: v.get(day) ?? 0 });
  }
  return out;
}

export interface Dashboard {
  users: number;
  newUsers7: number;
  active: { queued: number; working: number; revision: number };
  overdue: number;
  dueSoon: number;
  delivered7: number;
  delivered30: number;
  ordersAll: number;
  revenue7: number;
  revenue30: number;
  revenueAll: number;
  creditsOutstanding: number;
  creditsHeld: number;
  creditsSold: number;
  avgDeliveryHours: number | null;
}

export async function dashboard(): Promise<Dashboard> {
  const t = now();
  const one = async (sql: string, args: Array<string | number> = []) => n((await get<{ v: number | null }>(sql, args))?.v);
  const active = await all<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM orders WHERE status IN ('queued','working','revision') GROUP BY status");
  const by = (s: string) => n(active.find((r) => r.status === s)?.n);
  const avg = await get<{ v: number | null }>("SELECT AVG(delivered_at - created_at) AS v FROM orders WHERE status = 'delivered' AND delivered_at IS NOT NULL AND revisions_used = 0");
  return {
    users: await one("SELECT COUNT(*) AS v FROM users"),
    newUsers7: await one("SELECT COUNT(*) AS v FROM users WHERE created_at >= ?", [t - 7 * DAY]),
    active: { queued: by("queued"), working: by("working"), revision: by("revision") },
    overdue: await one("SELECT COUNT(*) AS v FROM orders WHERE status IN ('queued','working','revision') AND due_at < ?", [t]),
    dueSoon: await one("SELECT COUNT(*) AS v FROM orders WHERE status IN ('queued','working','revision') AND due_at >= ? AND due_at < ?", [t, t + 2 * HOUR]),
    delivered7: await one("SELECT COUNT(*) AS v FROM orders WHERE status = 'delivered' AND delivered_at >= ?", [t - 7 * DAY]),
    delivered30: await one("SELECT COUNT(*) AS v FROM orders WHERE status = 'delivered' AND delivered_at >= ?", [t - 30 * DAY]),
    ordersAll: await one("SELECT COUNT(*) AS v FROM orders"),
    revenue7: await one("SELECT COALESCE(SUM(amount_cents),0) AS v FROM purchases WHERE status = 'paid' AND paid_at >= ?", [t - 7 * DAY]),
    revenue30: await one("SELECT COALESCE(SUM(amount_cents),0) AS v FROM purchases WHERE status = 'paid' AND paid_at >= ?", [t - 30 * DAY]),
    revenueAll: await one("SELECT COALESCE(SUM(amount_cents),0) AS v FROM purchases WHERE status = 'paid'"),
    creditsOutstanding: await one("SELECT COALESCE(SUM(delta),0) AS v FROM ledger"),
    creditsHeld: await one("SELECT COALESCE(SUM(held_credits),0) AS v FROM orders WHERE status IN ('queued','working','revision')"),
    creditsSold: await one("SELECT COALESCE(SUM(credits),0) AS v FROM purchases WHERE status = 'paid'"),
    avgDeliveryHours: avg?.v ? Math.round((n(avg.v) / HOUR) * 10) / 10 : null,
  };
}

/* ------------------------------ Orders ------------------------------ */

export type OrderFilter = "active" | "delivered" | "cancelled" | "all";

export async function listOrders(filter: OrderFilter, q: string): Promise<OrderRow[]> {
  const where: string[] = [];
  const args: Array<string | number> = [];
  if (filter === "active") where.push("o.status IN ('queued','working','revision')");
  else if (filter === "delivered") where.push("o.status = 'delivered'");
  else if (filter === "cancelled") where.push("o.status = 'cancelled'");
  const term = q.trim();
  if (term) {
    where.push("(o.code LIKE ? OR o.title LIKE ? OR u.email LIKE ?)");
    const like = `%${term.replace(/[%_]/g, "")}%`;
    args.push(like, like, like);
  }
  const order = filter === "active" ? "o.urgent DESC, o.due_at ASC" : "o.created_at DESC";
  return all<OrderRow>(
    `SELECT o.*, u.email, u.name AS user_name FROM orders o JOIN users u ON u.id = o.user_id ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY ${order} LIMIT 300`,
    args,
  );
}

export async function orderFull(idOrCode: string): Promise<{ order: OrderRow; revisions: Array<{ id: string; note: string; links: string | null; status: string; created_at: number }>; user: UserRow } | null> {
  const order = await get<OrderRow>("SELECT o.*, u.email, u.name AS user_name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ? OR o.code = ?", [idOrCode, idOrCode]);
  if (!order) return null;
  const revisions = await all<{ id: string; note: string; links: string | null; status: string; created_at: number }>("SELECT id, note, links, status, created_at FROM revisions WHERE order_id = ? ORDER BY created_at DESC", [order.id]);
  const user = (await userFull(order.user_id)) as UserRow;
  return { order, revisions, user };
}

/* ------------------------------ Users ------------------------------ */

const USER_SELECT = `SELECT u.*,
  (SELECT COALESCE(SUM(delta), 0) FROM ledger l WHERE l.user_id = u.id) AS credits,
  (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders
  FROM users u`;

export async function listUsers(q: string): Promise<UserRow[]> {
  const term = q.trim();
  if (!term) return all<UserRow>(`${USER_SELECT} ORDER BY u.created_at DESC LIMIT 300`);
  const like = `%${term.replace(/[%_]/g, "")}%`;
  return all<UserRow>(`${USER_SELECT} WHERE u.email LIKE ? OR u.name LIKE ? ORDER BY u.created_at DESC LIMIT 300`, [like, like]);
}

export async function userFull(id: string): Promise<UserRow | null> {
  return get<UserRow>(`${USER_SELECT} WHERE u.id = ?`, [id]);
}

export async function userLedger(id: string, limit = 100) {
  return all<{ id: number; delta: number; kind: string; ref: string | null; note: string | null; created_at: number }>("SELECT id, delta, kind, ref, note, created_at FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT ?", [id, limit]);
}

export async function userOrderRows(id: string): Promise<Order[]> {
  return all<Order>("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100", [id]);
}

export async function userPurchases(id: string): Promise<Purchase[]> {
  return all<Purchase>("SELECT * FROM purchases WHERE user_id = ? ORDER BY created_at DESC LIMIT 100", [id]);
}

/* ------------------------------ Other lists ------------------------------ */

export async function adminPurchases(status: string): Promise<Array<Purchase & { email: string }>> {
  const where = status === "all" ? "" : "WHERE p.status = ?";
  return all(`SELECT p.*, u.email FROM purchases p JOIN users u ON u.id = p.user_id ${where} ORDER BY p.created_at DESC LIMIT 300`, status === "all" ? [] : [status]);
}

export interface RefundRow {
  id: string;
  user_id: string | null;
  email: string;
  order_code: string | null;
  purchase_id: string | null;
  reason: string;
  details: string | null;
  status: string;
  admin_note: string | null;
  created_at: number;
  updated_at: number | null;
}

export async function listRefundRequests(): Promise<RefundRow[]> {
  return all<RefundRow>("SELECT * FROM refunds ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'reviewing' THEN 1 ELSE 2 END, created_at DESC LIMIT 300");
}

export interface ContactRow {
  id: string;
  name: string | null;
  email: string;
  subject: string | null;
  message: string;
  created_at: number;
  handled: number;
}

export async function listContactRows(): Promise<ContactRow[]> {
  return all<ContactRow>("SELECT * FROM contacts ORDER BY handled ASC, created_at DESC LIMIT 300");
}

export async function mailLog(limit = 60) {
  return all<{ id: number; to_addr: string; subject: string; kind: string | null; status: string; error: string | null; created_at: number }>("SELECT * FROM mail_log ORDER BY id DESC LIMIT ?", [limit]);
}

export async function qaRows() {
  return all<{ id: number; question: string; keywords: string; answer: string; enabled: number }>("SELECT * FROM qa ORDER BY id");
}

export async function couponRows(): Promise<Coupon[]> {
  return all<Coupon>("SELECT * FROM coupons ORDER BY created_at DESC");
}

export async function recipientCount(mode: string): Promise<number> {
  if (mode === "all") return n((await get<{ v: number }>("SELECT COUNT(*) AS v FROM users WHERE blocked = 0 AND marketing_ok = 1"))?.v);
  if (mode === "buyers") return n((await get<{ v: number }>("SELECT COUNT(*) AS v FROM users WHERE blocked = 0 AND marketing_ok = 1 AND EXISTS (SELECT 1 FROM purchases p WHERE p.user_id = users.id AND p.status = 'paid')"))?.v);
  if (mode === "active") return n((await get<{ v: number }>("SELECT COUNT(*) AS v FROM users WHERE blocked = 0 AND marketing_ok = 1 AND plan_until > ?", [now()]))?.v);
  return 1;
}
