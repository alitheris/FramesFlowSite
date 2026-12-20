import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import { mkdirSync } from "node:fs";
import path from "node:path";

type Row = Record<string, any>;

const g = globalThis as unknown as { __ffDb?: Client; __ffReady?: Promise<void> };

function client(): Client {
  if (g.__ffDb) return g.__ffDb;
  const url = process.env.DATABASE_URL || "file:./data/framesflow.db";
  if (url.startsWith("file:")) {
    const p = url.slice(5).replace(/^\/\//, "");
    try {
      mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
    } catch {}
  }
  g.__ffDb = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  return g.__ffDb;
}

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT, avatar TEXT,
    role TEXT NOT NULL DEFAULT 'user', created_at INTEGER NOT NULL, last_login_at INTEGER,
    login_count INTEGER NOT NULL DEFAULT 0, plan_id TEXT, plan_until INTEGER,
    rev_window_start INTEGER, rev_used INTEGER NOT NULL DEFAULT 0,
    blocked INTEGER NOT NULL DEFAULT 0, marketing_ok INTEGER NOT NULL DEFAULT 1, notes TEXT,
    sample_used INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL, ua TEXT, ip TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  // One row per visitor per day. vid is a daily-rotating hash, so no IP address or cookie is stored.
  `CREATE TABLE IF NOT EXISTS visits (
    day TEXT NOT NULL, vid TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 1, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL,
    PRIMARY KEY (day, vid)
  )`,
  `CREATE TABLE IF NOT EXISTS otps (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, code_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_otps_email ON otps(email, created_at)`,
  `CREATE TABLE IF NOT EXISTS ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, delta INTEGER NOT NULL,
    kind TEXT NOT NULL, ref TEXT, note TEXT, created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ledger_user ON ledger(user_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, plan_id TEXT NOT NULL, credits INTEGER NOT NULL,
    amount_cents INTEGER NOT NULL, list_cents INTEGER NOT NULL, coupon TEXT, provider TEXT NOT NULL,
    provider_ref TEXT, status TEXT NOT NULL, created_at INTEGER NOT NULL, paid_at INTEGER, payer_note TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id)`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL, status TEXT NOT NULL,
    title TEXT NOT NULL, script_url TEXT, voice_url TEXT, voice_missing INTEGER NOT NULL DEFAULT 0,
    ref_url TEXT, notes TEXT,
    mix_clips INTEGER NOT NULL, mix_stock INTEGER NOT NULL, mix_2d INTEGER NOT NULL, mix_3d INTEGER NOT NULL,
    est_minutes REAL NOT NULL, est_credits INTEGER NOT NULL, held_credits INTEGER NOT NULL DEFAULT 0,
    final_minutes REAL, final_credits INTEGER, breakdown TEXT,
    plan_id TEXT, created_at INTEGER NOT NULL, due_at INTEGER NOT NULL, extra_minutes INTEGER NOT NULL DEFAULT 0,
    urgent INTEGER NOT NULL DEFAULT 0, delivered_at INTEGER, video_url TEXT, delivery_note TEXT,
    mail_sent_at INTEGER, content_purged_at INTEGER, video_purged_at INTEGER,
    revisions_used INTEGER NOT NULL DEFAULT 0, discord_msg_id TEXT, admin_note TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, order_id TEXT, role TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'text', body TEXT NOT NULL, meta TEXT, created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id, id)`,
  `CREATE TABLE IF NOT EXISTS revisions (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL, user_id TEXT NOT NULL, note TEXT NOT NULL, links TEXT,
    status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY, kind TEXT NOT NULL, value INTEGER NOT NULL DEFAULT 0, plans TEXT,
    max_uses INTEGER, used INTEGER NOT NULL DEFAULT 0, per_user INTEGER NOT NULL DEFAULT 1,
    starts_at INTEGER, expires_at INTEGER, active INTEGER NOT NULL DEFAULT 1, note TEXT, created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS coupon_uses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, user_id TEXT NOT NULL, purchase_id TEXT, created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_coupon_uses ON coupon_uses(code, user_id)`,
  `CREATE TABLE IF NOT EXISTS refunds (
    id TEXT PRIMARY KEY, user_id TEXT, email TEXT NOT NULL, order_code TEXT, purchase_id TEXT, reason TEXT NOT NULL,
    details TEXT, status TEXT NOT NULL DEFAULT 'new', admin_note TEXT, created_at INTEGER NOT NULL, updated_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS qa (
    id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL, keywords TEXT NOT NULL, answer TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS game_runs (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, seed INTEGER NOT NULL, score INTEGER, credits INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL, finished_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_game_user ON game_runs(user_id, started_at)`,
  `CREATE TABLE IF NOT EXISTS mail_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, to_addr TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT, status TEXT NOT NULL, error TEXT, created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY, name TEXT, email TEXT NOT NULL, subject TEXT, message TEXT NOT NULL, created_at INTEGER NOT NULL, handled INTEGER NOT NULL DEFAULT 0
  )`,
];

const DEFAULT_QA: Array<[string, string, string]> = [
  ["How long does a video take?", "how long,how much time,delivery time,turnaround,when will,deliver,hours", "Standard clip and stock videos are delivered within 6 hours. Videos with a lot of 2D animation take longer, and 3D takes the longest. Your order page shows the exact countdown for your video."],
  ["Can I change my brief after I submit it?", "change brief,edit order,update order,add something,forgot to,change script", "Yes, until delivery. Send the details in the chat or by email to the support address and we will add them to your order. Larger changes can move your delivery time."],
  ["What file will I get?", "format,file,resolution,1080,4k,mp4,export", "You receive an MP4 in 16:9 at up to 1080p, ready to upload to YouTube. You can download it from your order page."],
  ["Do you write the script or record the voiceover?", "write script,script writing,do you write,need a script,record voiceover,no voiceover", "No. You send us the finished voiceover and we build the video from it. If you do not have a voiceover yet, our partner KukuLabs (kukulabs.online) makes AI voiceovers."],
  ["Does a person check every video?", "human,person,reviewed,review,checked,ai slop,quality,real person", "Yes. A person checks and reviews every video before it is delivered. We do not send raw AI output."],
  ["Can I use my own voiceover?", "own voice,my voice,voiceover,voice over,narration", "Yes. Paste a link to your audio file in the order form. Make sure the link allows anyone with the link to view it."],
  ["What is a credit?", "what is a credit,credit mean,credits mean,how credits work", "One credit is about one minute of finished video in the clip style. Stock only costs 0.75 credit per minute, 2D animation 1.5, and 3D animation 2. Mixed videos are priced by the exact seconds of each style. See the credits page for worked examples."],
];

const DEFAULT_SETTINGS: Record<string, string> = {
  payment_mode_note: "",
  discord_webhook_url: "",
  support_note: "",
};

export async function ready(): Promise<Client> {
  const c = client();
  if (!g.__ffReady) {
    g.__ffReady = (async () => {
      await c.batch(SCHEMA.map((sql) => ({ sql, args: [] })), "write");
      const n = await c.execute("SELECT COUNT(*) AS n FROM qa");
      if (Number(n.rows[0][0]) === 0) {
        await c.batch(
          DEFAULT_QA.map(([question, keywords, answer]) => ({ sql: "INSERT INTO qa (question, keywords, answer) VALUES (?,?,?)", args: [question, keywords, answer] })),
          "write",
        );
      }
      for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
        await c.execute({ sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?,?)", args: [k, v] });
      }
    })().catch((e) => {
      g.__ffReady = undefined;
      throw e;
    });
  }
  await g.__ffReady;
  return c;
}

function toRows(rs: { columns: string[]; rows: any[] }): Row[] {
  return rs.rows.map((r) => {
    const o: Row = {};
    rs.columns.forEach((col, i) => {
      o[col] = r[i];
    });
    return o;
  });
}

export async function all<T = Row>(sql: string, args: InValue[] = []): Promise<T[]> {
  const c = await ready();
  return toRows(await c.execute({ sql, args })) as T[];
}

export async function get<T = Row>(sql: string, args: InValue[] = []): Promise<T | null> {
  const rows = await all<T>(sql, args);
  return rows[0] ?? null;
}

export async function run(sql: string, args: InValue[] = []): Promise<{ changes: number; lastId: number | null }> {
  const c = await ready();
  const r = await c.execute({ sql, args });
  return { changes: r.rowsAffected, lastId: r.lastInsertRowid != null ? Number(r.lastInsertRowid) : null };
}

/** Run several statements atomically. */
export async function tx(stmts: Array<{ sql: string; args?: InValue[] }>): Promise<void> {
  const c = await ready();
  await c.batch(stmts.map((s) => ({ sql: s.sql, args: s.args ?? [] })), "write");
}

export async function getSetting(key: string): Promise<string> {
  const r = await get<{ value: string }>("SELECT value FROM settings WHERE key = ?", [key]);
  return r?.value ?? "";
}

export async function setSetting(key: string, value: string): Promise<void> {
  await run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, value]);
}

export type { Row };
