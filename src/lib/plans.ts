/**
 * Single source of truth for plans, prices, credit rates, delivery time and revision rules.
 * Pure module: safe to import from client and server code.
 */

export type StyleKey = "clips" | "stock" | "anim2d" | "anim3d";

/** Credits charged per finished minute of each style. */
export const CREDIT_RATES: Record<StyleKey, number> = {
  stock: 0.75,
  clips: 1,
  anim2d: 1.5,
  anim3d: 2,
};

export const STYLE_LABEL: Record<StyleKey, string> = {
  clips: "YouTube and web clips",
  stock: "Stock footage",
  anim2d: "2D animation",
  anim3d: "3D animation",
};

export const STYLE_SHORT: Record<StyleKey, string> = {
  clips: "Clips",
  stock: "Stock",
  anim2d: "2D",
  anim3d: "3D",
};

export type Mix = Record<StyleKey, number>;

/** Typical video used for the "N+ videos" figures on the pricing page. */
export const TYPICAL_VIDEO_MINUTES = 8;
export const BASE_DELIVERY_HOURS = 6;
export const MAX_DELIVERY_HOURS = 24;
export const CONTENT_DELETE_HOURS = 2;
export const VIDEO_KEEP_DAYS = 6;

export function normalizeMix(input: Partial<Mix>): Mix {
  const keys: StyleKey[] = ["clips", "stock", "anim2d", "anim3d"];
  const raw = keys.map((k) => Math.max(0, Number(input[k]) || 0));
  const sum = raw.reduce((a, b) => a + b, 0);
  if (sum <= 0) return { clips: 100, stock: 0, anim2d: 0, anim3d: 0 };
  const scaled = raw.map((v) => (v / sum) * 100);
  const floored = scaled.map(Math.floor);
  let rest = 100 - floored.reduce((a, b) => a + b, 0);
  const order = scaled.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f);
  for (const o of order) {
    if (rest <= 0) break;
    floored[o.i] += 1;
    rest -= 1;
  }
  return { clips: floored[0], stock: floored[1], anim2d: floored[2], anim3d: floored[3] };
}

export interface CreditLine {
  key: StyleKey;
  label: string;
  percent: number;
  minutes: number;
  rate: number;
  credits: number;
}

export interface CreditQuote {
  minutes: number;
  lines: CreditLine[];
  /** Exact total before rounding. */
  raw: number;
  /** What is deducted: raw rounded down, never below 1. */
  charged: number;
}

const r4 = (n: number) => Math.round(n * 10000) / 10000;

export function quoteCredits(minutes: number, mixIn: Partial<Mix>): CreditQuote {
  const mins = Math.max(1, Number(minutes) || 1);
  const mix = normalizeMix(mixIn);
  const keys: StyleKey[] = ["clips", "stock", "anim2d", "anim3d"];
  const lines: CreditLine[] = keys
    .filter((k) => mix[k] > 0)
    .map((k) => {
      const m = r4((mins * mix[k]) / 100);
      return { key: k, label: STYLE_LABEL[k], percent: mix[k], minutes: m, rate: CREDIT_RATES[k], credits: r4(m * CREDIT_RATES[k]) };
    });
  const raw = r4(lines.reduce((a, l) => a + l.credits, 0));
  const charged = Math.max(1, Math.floor(raw + 1e-6));
  return { minutes: mins, lines, raw, charged };
}

/** Promised delivery window in hours. Animation takes longer than clips and stock. */
export function deliveryHours(mixIn: Partial<Mix>): number {
  const mix = normalizeMix(mixIn);
  const hours = BASE_DELIVERY_HOURS + (mix.anim2d / 100) * 6 + (mix.anim3d / 100) * 12;
  return Math.min(MAX_DELIVERY_HOURS, Math.ceil(hours - 1e-9));
}

/* ----------------------------- Plans ----------------------------- */

export type PlanId = "basic" | "basic-plus" | "basic-pro" | "creator" | "creator-pro" | "ultra";

export interface Plan {
  id: PlanId;
  name: string;
  /** Fixed price in USD. Null for the custom plan. */
  priceUsd: number | null;
  credits: number | null;
  approxVideos: string;
  concurrent: number;
  revisions: { per: "month" | "video"; count: number };
  tagline: string;
  badge?: string;
}

export const PLANS: Plan[] = [
  { id: "basic", name: "Basic", priceUsd: 25, credits: 15, approxVideos: "2+", concurrent: 1, revisions: { per: "month", count: 1 }, tagline: "Test the process with a first video." },
  { id: "basic-plus", name: "Basic Plus", priceUsd: 79, credits: 55, approxVideos: "7+", concurrent: 1, revisions: { per: "month", count: 3 }, tagline: "About one video a week." },
  { id: "basic-pro", name: "Basic Pro", priceUsd: 199, credits: 155, approxVideos: "20+", concurrent: 1, revisions: { per: "month", count: 8 }, tagline: "A steady schedule for one channel." },
  { id: "creator", name: "Creator", priceUsd: 599, credits: 500, approxVideos: "50+", concurrent: 1, revisions: { per: "month", count: 15 }, tagline: "Built for channels that publish often." },
  { id: "creator-pro", name: "Creator Pro", priceUsd: 1899, credits: 2000, approxVideos: "200+", concurrent: 1, revisions: { per: "month", count: 30 }, tagline: "Volume for several channels.", badge: "Lowest price per credit" },
  { id: "ultra", name: "Creator Ultra", priceUsd: null, credits: null, approxVideos: "your choice", concurrent: 2, revisions: { per: "video", count: 1 }, tagline: "Pick your own credits and run 2 videos at once.", badge: "2 videos at once" },
];

export const PLAN_BY_ID: Record<PlanId, Plan> = Object.fromEntries(PLANS.map((p) => [p.id, p])) as Record<PlanId, Plan>;
export const FIXED_PLANS = PLANS.filter((p) => p.priceUsd !== null);

export const ULTRA_MIN = 100;
export const ULTRA_MAX = 4000;
export const ULTRA_STEP = 100;

/** [credits, USD per credit] anchor points. Rates are interpolated inside each band. */
const ULTRA_BANDS: Array<[[number, number], [number, number]]> = [
  // Up to 500 credits: a little above the Creator plan rate of 1.198.
  [[100, 1.45], [500, 1.26]],
  // 600 to 2000: under the Creator rate, above the Creator Pro rate of 0.9495.
  [[600, 1.18], [2000, 0.97]],
  // Above 2000: under the Creator Pro rate.
  [[2100, 0.93], [4000, 0.78]],
];

export function ultraRate(credits: number): number {
  const c = Math.min(ULTRA_MAX, Math.max(ULTRA_MIN, credits));
  for (const [[c0, r0], [c1, r1]] of ULTRA_BANDS) {
    if (c >= c0 && c <= c1) return r0 + ((c - c0) / (c1 - c0)) * (r1 - r0);
  }
  // Gaps between bands (501-599, 2001-2099): use the next band's first rate.
  if (c < 600) return 1.18;
  return 0.93;
}

export function ultraPrice(credits: number): number {
  const c = Math.min(ULTRA_MAX, Math.max(ULTRA_MIN, Math.round(credits / ULTRA_STEP) * ULTRA_STEP));
  return Math.round(c * ultraRate(c));
}

export function isValidUltraCredits(c: number): boolean {
  return Number.isInteger(c) && c >= ULTRA_MIN && c <= ULTRA_MAX && c % ULTRA_STEP === 0;
}

export interface PlanQuote {
  planId: PlanId;
  credits: number;
  priceUsd: number;
}

export function quotePlan(planId: PlanId, ultraCredits?: number): PlanQuote | null {
  const plan = PLAN_BY_ID[planId];
  if (!plan) return null;
  if (plan.id === "ultra") {
    if (ultraCredits === undefined || !isValidUltraCredits(ultraCredits)) return null;
    return { planId: "ultra", credits: ultraCredits, priceUsd: ultraPrice(ultraCredits) };
  }
  return { planId: plan.id, credits: plan.credits as number, priceUsd: plan.priceUsd as number };
}

export const perCredit = (priceUsd: number, credits: number) => priceUsd / credits;

export function approxVideosFor(credits: number): number {
  return Math.floor(credits / TYPICAL_VIDEO_MINUTES);
}

export const usd = (n: number, digits = 0) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

export const fmtNum = (n: number, max = 2) => new Intl.NumberFormat("en-US", { maximumFractionDigits: max }).format(n);

/* ---------------------- Concurrency and revisions ---------------------- */

export const PLAN_ACTIVE_DAYS = 30;

export function concurrencyLimit(planId: PlanId | null | undefined): number {
  return planId ? PLAN_BY_ID[planId]?.concurrent ?? 1 : 1;
}

/** Revisions allowed. Ultra gets 1 per video. Users with no active plan get none. */
export function revisionRule(planId: PlanId | null | undefined): { per: "month" | "video" | "none"; count: number } {
  if (!planId) return { per: "none", count: 0 };
  const r = PLAN_BY_ID[planId]?.revisions;
  return r ? { per: r.per, count: r.count } : { per: "none", count: 0 };
}

export function revisionText(p: Pick<Plan, "revisions">): string {
  const n = p.revisions.count;
  return p.revisions.per === "video" ? `${n} revision per video` : `${n} revision${n === 1 ? "" : "s"} per month`;
}

/* ---------------------------- Examples ---------------------------- */

export interface CreditExample {
  id: string;
  title: string;
  minutes: number;
  mix: Mix;
  note: string;
}

export const CREDIT_EXAMPLES: CreditExample[] = [
  { id: "mixed-10", title: "10 minute mixed documentary", minutes: 10, mix: { clips: 50, stock: 10, anim2d: 10, anim3d: 30 }, note: "The mix is half clips, a third 3D, with some 2D and stock. 3D takes longer, so the delivery window is longer too." },
  { id: "clips-8", title: "8 minute clip-based story", minutes: 8, mix: { clips: 100, stock: 0, anim2d: 0, anim3d: 0 }, note: "Straight clipping is the baseline: 1 credit per minute." },
  { id: "stock-5", title: "5 minute stock explainer", minutes: 5, mix: { clips: 0, stock: 100, anim2d: 0, anim3d: 0 }, note: "Stock only is the cheapest style. The total rounds down." },
  { id: "twod-6", title: "6 minute 2D animated video", minutes: 6, mix: { clips: 0, stock: 0, anim2d: 100, anim3d: 0 }, note: "Fully animated in 2D at 1.5 credits per minute." },
  { id: "blend-12", title: "12 minute stock and clips blend", minutes: 12, mix: { clips: 60, stock: 40, anim2d: 0, anim3d: 0 }, note: "A common budget mix for news and finance recaps." },
  { id: "story-15", title: "15 minute animated story", minutes: 15, mix: { clips: 50, stock: 0, anim2d: 30, anim3d: 20 }, note: "A longer video with both animation styles." },
  { id: "sample-1", title: "1 minute free sample", minutes: 1, mix: { clips: 100, stock: 0, anim2d: 0, anim3d: 0 }, note: "A sample coupon gives exactly 1 credit, which covers 1 minute of clip-based video." },
];
