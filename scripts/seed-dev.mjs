// Local test data. Safe to run more than once. Refuses to touch anything but a local SQLite file.
//   node scripts/seed-dev.mjs
//
// Creates:
//   buyer@framesflow.test   Creator plan, 120 credits, ready to place an order
//   WELCOME20               20 percent off any plan
//   SAMPLE1                 free 1 credit sample coupon (redeem from the dashboard)
import { createClient } from "@libsql/client";
import { randomBytes } from "node:crypto";

const url = process.env.DATABASE_URL || "file:./data/dev.db";
if (!url.startsWith("file:")) {
  console.error(`Refusing to seed ${url.split("?")[0]}. This script only writes to a local file database.`);
  process.exit(1);
}

const db = createClient({ url });
const now = Date.now();
const DAY = 24 * 3600 * 1000;

try {
  await db.execute("SELECT 1 FROM users LIMIT 1");
} catch {
  console.error("The tables do not exist yet. Start the app once (npm run dev), open any page, then run this again.");
  process.exit(1);
}

const buyerEmail = "buyer@framesflow.test";
let u = (await db.execute({ sql: "SELECT id FROM users WHERE email = ?", args: [buyerEmail] })).rows[0];
if (!u) {
  const id = "u_" + randomBytes(8).toString("hex");
  await db.execute({
    sql: "INSERT INTO users (id, email, name, role, created_at, login_count, plan_id, plan_until) VALUES (?,?,?,?,?,?,?,?)",
    args: [id, buyerEmail, "Test Buyer", "user", now, 0, "creator", now + 30 * DAY],
  });
  u = { id };
} else {
  await db.execute({ sql: "UPDATE users SET plan_id = 'creator', plan_until = ? WHERE email = ?", args: [now + 30 * DAY, buyerEmail] });
}
const uid = String(u.id);
const seeded = (await db.execute({ sql: "SELECT COUNT(*) AS n FROM ledger WHERE user_id = ? AND note = 'Dev seed'", args: [uid] })).rows[0];
if (Number(seeded.n) === 0) {
  await db.execute({ sql: "INSERT INTO ledger (user_id, delta, kind, ref, note, created_at) VALUES (?,?,?,?,?,?)", args: [uid, 120, "admin", null, "Dev seed", now] });
}

await db.execute({
  sql: "INSERT OR IGNORE INTO coupons (code, kind, value, plans, max_uses, used, per_user, starts_at, expires_at, active, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
  args: ["WELCOME20", "percent", 20, null, null, 0, 1, null, now + 365 * DAY, 1, "Dev seed", now],
});
await db.execute({
  sql: "INSERT OR IGNORE INTO coupons (code, kind, value, plans, max_uses, used, per_user, starts_at, expires_at, active, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
  args: ["SAMPLE1", "sample", 1, null, null, 0, 1, null, now + 365 * DAY, 1, "Dev seed", now],
});

// Bring the bot answers of an older local database in line with the voiceover-first wording.
await db.execute({
  sql: "UPDATE qa SET question = ?, keywords = ?, answer = ? WHERE question = 'Do you write the script?'",
  args: [
    "Do you write the script or record the voiceover?",
    "write script,script writing,do you write,need a script,record voiceover,no voiceover",
    "No. You send us the finished voiceover and we build the video from it. If you do not have a voiceover yet, our partner KukuLabs (kukulabs.online) makes AI voiceovers.",
  ],
});
const human = (await db.execute("SELECT COUNT(*) AS n FROM qa WHERE question = 'Does a person check every video?'")).rows[0];
if (Number(human.n) === 0) {
  await db.execute({
    sql: "INSERT INTO qa (question, keywords, answer) VALUES (?,?,?)",
    args: ["Does a person check every video?", "human,person,reviewed,review,checked,ai slop,quality,real person", "Yes. A person checks and reviews every video before it is delivered. We do not send raw AI output."],
  });
}

console.log("Seeded: buyer@framesflow.test (Creator plan, 120 credits), coupons WELCOME20 and SAMPLE1.");
