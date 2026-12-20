import "server-only";
import { createHmac } from "node:crypto";
import { all, get, run } from "./db";
import { DAY, now } from "./util";

/** Cookie-less visit counting. A visitor is a hash of IP address, browser and date, so it cannot be followed across days. */

const BOT = /bot|crawl|spider|slurp|preview|monitor|uptime|lighthouse|pingdom|headless|facebookexternalhit|curl\/|wget|python-requests|go-http-client|node-fetch|axios|okhttp/i;

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

export function visitorId(ip: string, ua: string, day: string): string {
  const secret = process.env.AUTH_SECRET || "framesflow-dev";
  return createHmac("sha256", secret).update(`${day}|${ip}|${ua}`).digest("hex").slice(0, 24);
}

export async function recordVisit(ip: string, ua: string): Promise<void> {
  if (!ua || BOT.test(ua)) return;
  const t = now();
  const day = dayOf(t);
  await run(
    "INSERT INTO visits (day, vid, views, first_at, last_at) VALUES (?,?,1,?,?) ON CONFLICT(day, vid) DO UPDATE SET views = views + 1, last_at = excluded.last_at",
    [day, visitorId(ip, ua, day), t, t],
  );
}

const n = (v: unknown) => Number(v ?? 0);

export interface TrafficStats {
  visitors: { today: number; d7: number; d30: number; all: number };
  views: { today: number; d7: number; d30: number; all: number };
}

export async function trafficStats(): Promise<TrafficStats> {
  const t = now();
  const today = dayOf(t);
  const d7 = dayOf(t - 6 * DAY);
  const d30 = dayOf(t - 29 * DAY);
  const r = await get<Record<string, number | null>>(
    `SELECT COUNT(*) AS v_all, COALESCE(SUM(views), 0) AS p_all,
            COALESCE(SUM(CASE WHEN day = ? THEN 1 ELSE 0 END), 0) AS v_today, COALESCE(SUM(CASE WHEN day = ? THEN views ELSE 0 END), 0) AS p_today,
            COALESCE(SUM(CASE WHEN day >= ? THEN 1 ELSE 0 END), 0) AS v_7, COALESCE(SUM(CASE WHEN day >= ? THEN views ELSE 0 END), 0) AS p_7,
            COALESCE(SUM(CASE WHEN day >= ? THEN 1 ELSE 0 END), 0) AS v_30, COALESCE(SUM(CASE WHEN day >= ? THEN views ELSE 0 END), 0) AS p_30
     FROM visits`,
    [today, today, d7, d7, d30, d30],
  );
  return {
    visitors: { today: n(r?.v_today), d7: n(r?.v_7), d30: n(r?.v_30), all: n(r?.v_all) },
    views: { today: n(r?.p_today), d7: n(r?.p_7), d30: n(r?.p_30), all: n(r?.p_all) },
  };
}

export async function visitSeries(days = 14): Promise<Array<{ day: string; visitors: number }>> {
  const since = dayOf(now() - (days - 1) * DAY);
  const rows = await all<{ day: string; c: number }>("SELECT day, COUNT(*) AS c FROM visits WHERE day >= ? GROUP BY day", [since]);
  const m = new Map(rows.map((r) => [r.day, n(r.c)]));
  const out: Array<{ day: string; visitors: number }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = dayOf(now() - i * DAY);
    out.push({ day, visitors: m.get(day) ?? 0 });
  }
  return out;
}

export interface LoginStats {
  accounts: number;
  everSignedIn: number;
  h24: number;
  d7: number;
  d30: number;
}

/** People who have signed in, from the account records. */
export async function loginStats(): Promise<LoginStats> {
  const t = now();
  const r = await get<Record<string, number | null>>(
    `SELECT COUNT(*) AS accounts,
            COALESCE(SUM(CASE WHEN login_count > 0 THEN 1 ELSE 0 END), 0) AS ever,
            COALESCE(SUM(CASE WHEN last_login_at >= ? THEN 1 ELSE 0 END), 0) AS h24,
            COALESCE(SUM(CASE WHEN last_login_at >= ? THEN 1 ELSE 0 END), 0) AS d7,
            COALESCE(SUM(CASE WHEN last_login_at >= ? THEN 1 ELSE 0 END), 0) AS d30
     FROM users`,
    [t - DAY, t - 7 * DAY, t - 30 * DAY],
  );
  return { accounts: n(r?.accounts), everSignedIn: n(r?.ever), h24: n(r?.h24), d7: n(r?.d7), d30: n(r?.d30) };
}
