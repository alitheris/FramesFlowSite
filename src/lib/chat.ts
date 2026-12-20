import "server-only";
import { all, run } from "./db";
import { now } from "./util";

export type MsgKind = "text" | "quiz" | "timer" | "delivery" | "notice";
export interface Msg {
  id: number;
  user_id: string;
  order_id: string | null;
  role: "user" | "bot" | "admin";
  kind: MsgKind;
  body: string;
  meta: string | null;
  created_at: number;
}

export async function postMessage(userId: string, role: Msg["role"], body: string, kind: MsgKind = "text", orderId: string | null = null, meta: object | null = null): Promise<number> {
  const r = await run("INSERT INTO messages (user_id, order_id, role, kind, body, meta, created_at) VALUES (?,?,?,?,?,?,?)", [
    userId,
    orderId,
    role,
    kind,
    body,
    meta ? JSON.stringify(meta) : null,
    now(),
  ]);
  return r.lastId ?? 0;
}

export const postBot = (userId: string, body: string, kind: MsgKind = "text", orderId: string | null = null, meta: object | null = null) =>
  postMessage(userId, "bot", body, kind, orderId, meta);

export async function listMessages(userId: string, limit = 120): Promise<Msg[]> {
  const rows = await all<Msg>("SELECT * FROM messages WHERE user_id = ? ORDER BY id DESC LIMIT ?", [userId, limit]);
  return rows.reverse();
}
