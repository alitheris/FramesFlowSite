import "server-only";
import { all, get } from "./db";
import type { User } from "./auth";
import { balance, hasPaidPlan } from "./credits";
import { listMessages, postBot, postMessage } from "./chat";
import { activeOrders, concurrencyMessage, effectivePlan, revisionState, userOrders } from "./orders";
import { concurrencyLimit, PLAN_BY_ID } from "./plans";
import { SITE, RETENTION_NOTICE } from "./config";
import { clampStr, fmtDuration, now } from "./util";

export const FIRST_MESSAGE = "I want to make a video";

const NEW_ORDER = /(make|create|order|start|want|need|build|produce|do)\b.*\bvideo|another video|new video|new order|second video|one more video/i;

interface Qa {
  id: number;
  question: string;
  keywords: string;
  answer: string;
}

async function customAnswer(text: string): Promise<string | null> {
  const rows = await all<Qa>("SELECT * FROM qa WHERE enabled = 1");
  const t = text.toLowerCase();
  let best: { score: number; a: string } | null = null;
  for (const r of rows) {
    let score = 0;
    for (const kw of r.keywords.split(",")) {
      const k = kw.trim().toLowerCase();
      if (k && t.includes(k)) score += k.length;
    }
    if (score > 0 && (!best || score > best.score)) best = { score, a: r.answer };
  }
  return best?.a ?? null;
}

export async function hasOpenQuiz(userId: string): Promise<boolean> {
  const r = await get<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE user_id = ? AND kind = 'quiz' AND meta LIKE '%\"state\":\"open\"%'", [userId]);
  return (r?.n ?? 0) > 0;
}

export async function seedWelcome(userId: string): Promise<void> {
  const msgs = await listMessages(userId, 1);
  if (msgs.length) return;
  await postBot(
    userId,
    "Hi, I'm the FramesFlow assistant. I take your order, track your timer and answer quick questions about credits, revisions and delivery. Press send to start your first video.",
  );
}

export async function handleUserMessage(user: User, rawText: string): Promise<void> {
  const text = clampStr(rawText, 500);
  if (!text) return;
  await postMessage(user.id, "user", text);
  const t = text.toLowerCase();
  const plan = effectivePlan(user);
  const limit = concurrencyLimit(plan);

  // 1. Start a video.
  if (NEW_ORDER.test(text)) {
    if (await hasOpenQuiz(user.id)) {
      await postBot(user.id, "Your order form is already open above. Fill it in and press Submit order.");
      return;
    }
    const bal = await balance(user.id);
    if (bal < 1) {
      await postBot(user.id, "You need at least 1 credit to start a video. Choose a plan on the pricing page, or redeem a free sample code from your dashboard.", "notice");
      return;
    }
    const active = await activeOrders(user.id);
    if (active.length >= limit) {
      await postBot(user.id, concurrencyMessage(plan, limit), "notice");
      return;
    }
    if (!(await hasPaidPlan(user.id))) {
      await postBot(user.id, "This will be a free sample, so the finished video carries the Made with FramesFlow badge. Buying any plan removes it from your videos. The free sample page has the details.", "notice");
    }
    await postBot(user.id, "Great. Fill in the details below. I need a topic, the length, your voiceover link and the mix of footage you want. A script link is optional.");
    await postBot(user.id, "Order form", "quiz", null, { state: "open" });
    return;
  }

  // 2. Time left on an active order.
  const active = await activeOrders(user.id);
  if (/(time|long|left|remaining|eta|status|ready|when|deadline|timer)/.test(t) && /(left|remaining|status|eta|ready|when|timer|my (video|order)|deadline)/.test(t)) {
    if (!active.length) {
      const all = await userOrders(user.id);
      const last = all[0];
      await postBot(user.id, last ? `You have no video in progress. Your latest order ${last.code} is ${last.status}.` : "You have no order yet. Say \"I want to make a video\" to start one.");
      return;
    }
    const lines = active.map((o) => {
      const left = o.due_at - now();
      return left > 0 ? `${o.code} (${o.title}): ${fmtDuration(left)} left.` : `${o.code} (${o.title}): past its target time. We are finishing it now.`;
    });
    await postBot(user.id, lines.join("\n"));
    return;
  }

  // 3. Admin-defined answers.
  const custom = await customAnswer(text);
  if (custom) {
    await postBot(user.id, custom);
    return;
  }

  // 4. Built-in answers.
  if (/(balance|how many credits|credits left|my credits)/.test(t)) {
    const bal = await balance(user.id);
    await postBot(user.id, `Your balance is ${bal} credit${bal === 1 ? "" : "s"}.${plan ? ` Your plan: ${PLAN_BY_ID[plan].name}.` : ""}`);
    return;
  }
  if (/(refund|money back|chargeback)/.test(t)) {
    await postBot(user.id, "You can ask for a refund on the refund page. Tell us why and which order it concerns. A person reviews every request.", "notice");
    return;
  }
  if (/(revision|revise|change my video|fix my video|edit my video)/.test(t)) {
    const delivered = (await userOrders(user.id)).find((o) => o.status === "delivered");
    if (!delivered) {
      await postBot(user.id, "You can request a revision once a video is delivered. Open the order page and press Request revision.");
      return;
    }
    const st = await revisionState(user, delivered);
    await postBot(user.id, `For ${delivered.code}: ${st.summary} Open the order page and press Request revision.`);
    return;
  }
  if (/(upgrade|ultra|two videos|2 videos|concurrent|at once|same time|parallel)/.test(t)) {
    await postBot(user.id, "Standard plans make 1 video at a time. Creator Ultra lets you run 2 videos at once and you choose your credits from 100 to 4,000.", "notice");
    return;
  }
  if (/(credit|price|cost|how much)/.test(t)) {
    await postBot(user.id, "Credits are charged per finished minute: stock 0.75, clips 1, 2D animation 1.5, 3D animation 2. Mixed videos are priced by the exact seconds of each style. The credits page has worked examples.", "notice");
    return;
  }
  if (/(delete|deleted|retention|privacy|how long.*(keep|stay)|stored)/.test(t)) {
    await postBot(user.id, RETENTION_NOTICE);
    return;
  }
  if (/^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/.test(t)) {
    await postBot(user.id, "Hello. You can start a video, check your timer, or ask about credits and revisions.");
    return;
  }
  if (/(thanks|thank you|thx)/.test(t)) {
    await postBot(user.id, "You are welcome.");
    return;
  }
  await postBot(user.id, `I can start a video, show your timer, check your balance and explain credits, revisions and delivery. For anything else, email ${SITE.contactEmail} and a person will answer.`);
}
