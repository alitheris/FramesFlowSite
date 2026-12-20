import "server-only";
import type { User } from "./auth";
import { listMessages } from "./chat";
import { balance } from "./credits";
import { activeOrders, effectivePlan, userOrders } from "./orders";
import { PLAN_BY_ID, concurrencyLimit } from "./plans";

export interface ClientMsg {
  id: number;
  role: "user" | "bot" | "admin";
  kind: "text" | "quiz" | "timer" | "delivery" | "notice";
  body: string;
  orderId: string | null;
  meta: Record<string, unknown> | null;
  at: number;
}

export interface ClientOrder {
  id: string;
  code: string;
  title: string;
  status: string;
  createdAt: number;
  dueAt: number;
  deliveredAt: number | null;
}

export interface ChatState {
  messages: ClientMsg[];
  orders: ClientOrder[];
  credits: number;
  planName: string | null;
  limit: number;
  active: number;
}

export async function chatState(user: User): Promise<ChatState> {
  const [msgs, orders, credits, active] = await Promise.all([listMessages(user.id, 150), userOrders(user.id), balance(user.id), activeOrders(user.id)]);
  const plan = effectivePlan(user);
  return {
    messages: msgs.map((m) => {
      let meta: Record<string, unknown> | null = null;
      if (m.meta) {
        try {
          meta = JSON.parse(m.meta) as Record<string, unknown>;
        } catch {
          meta = null;
        }
      }
      return { id: m.id, role: m.role, kind: m.kind, body: m.body, orderId: m.order_id, meta, at: m.created_at };
    }),
    orders: orders.slice(0, 30).map((o) => ({ id: o.id, code: o.code, title: o.title, status: o.status, createdAt: o.created_at, dueAt: o.due_at, deliveredAt: o.delivered_at })),
    credits,
    planName: plan ? PLAN_BY_ID[plan].name : null,
    limit: concurrencyLimit(plan),
    active: active.length,
  };
}
