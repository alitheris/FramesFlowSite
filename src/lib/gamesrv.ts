import "server-only";
import { randomInt } from "node:crypto";
import { get, run } from "./db";
import { addLedger, balance } from "./credits";
import { postBot } from "./chat";
import { creditsForScore, replay, TICK_HZ } from "./game/engine";
import { GAME_DAILY_CAP } from "./game/rules";
import { DAY, now, uid } from "./util";

interface Run {
  id: string;
  user_id: string;
  seed: number;
  score: number | null;
  credits: number;
  started_at: number;
  finished_at: number | null;
}

export async function creditsEarnedToday(userId: string): Promise<number> {
  const r = await get<{ n: number | null }>("SELECT SUM(credits) AS n FROM game_runs WHERE user_id = ? AND started_at > ?", [userId, now() - DAY]);
  return Number(r?.n ?? 0);
}

export async function startRun(userId: string): Promise<{ runId: string; seed: number; remaining: number }> {
  const remaining = Math.max(0, GAME_DAILY_CAP - (await creditsEarnedToday(userId)));
  // Reuse a run that was handed out but never played, so reloading the page does not pile up rows.
  const idle = await get<Run>("SELECT * FROM game_runs WHERE user_id = ? AND finished_at IS NULL AND score IS NULL AND credits = 0 AND started_at > ? ORDER BY started_at DESC LIMIT 1", [userId, now() - 30 * 60_000]);
  if (idle) {
    await run("UPDATE game_runs SET started_at = ? WHERE id = ?", [now(), idle.id]);
    return { runId: idle.id, seed: idle.seed, remaining };
  }
  const id = uid("gr");
  const seed = randomInt(1, 2 ** 31);
  await run("INSERT INTO game_runs (id, user_id, seed, credits, started_at) VALUES (?,?,?,?,?)", [id, userId, seed, 0, now()]);
  return { runId: id, seed, remaining };
}

export type FinishResult =
  | { ok: true; score: number; awarded: number; totalForRun: number; remaining: number; credits: number; dead: boolean }
  | { ok: false; error: string };

/**
 * Replays the recorded jumps on the server's copy of the track. Credits are awarded from the replayed score,
 * never from a number the browser reports. Can be called at checkpoints and once more when the run ends.
 */
export async function submitRun(userId: string, runId: string, jumpsIn: unknown, ticksIn: unknown, final: boolean): Promise<FinishResult> {
  const r = await get<Run>("SELECT * FROM game_runs WHERE id = ? AND user_id = ?", [runId, userId]);
  if (!r) return { ok: false, error: "That run was not found." };
  if (r.finished_at) return { ok: false, error: "That run is already finished." };
  if (!Array.isArray(jumpsIn) || jumpsIn.length > 30000) return { ok: false, error: "The run data was not valid." };
  const ticks = Math.floor(Number(ticksIn));
  if (!Number.isFinite(ticks) || ticks < 1 || ticks > 60 * 60 * 20) return { ok: false, error: "The run data was not valid." };
  const jumps: number[] = [];
  for (const j of jumpsIn) {
    const n = Math.floor(Number(j));
    if (!Number.isFinite(n) || n < 1 || n > ticks) return { ok: false, error: "The run data was not valid." };
    jumps.push(n);
  }
  // The run cannot have lasted longer than the time since it started, plus a little network slack.
  const elapsedMs = now() - r.started_at;
  if ((ticks / TICK_HZ) * 1000 > elapsedMs + 4000) return { ok: false, error: "That run was reported faster than it can be played, so it was not counted." };

  const res = replay(r.seed, jumps, ticks);
  const earnedToday = await creditsEarnedToday(userId);
  const remainingBefore = Math.max(0, GAME_DAILY_CAP - earnedToday);
  const totalForRun = creditsForScore(res.score);
  const awarded = Math.max(0, Math.min(totalForRun - r.credits, remainingBefore));

  const best = Math.max(res.score, r.score ?? 0);
  await run("UPDATE game_runs SET score = ?, credits = credits + ?, finished_at = ? WHERE id = ?", [best, awarded, final ? now() : null, r.id]);
  if (awarded > 0) {
    await addLedger(userId, awarded, "game", r.id, `Reel Runner score ${res.score}`);
    await postBot(userId, `You scored ${res.score.toLocaleString("en-US")} in Reel Runner and earned ${awarded} free credit${awarded === 1 ? "" : "s"}.`, "notice");
  }
  return { ok: true, score: res.score, awarded, totalForRun: r.credits + awarded, remaining: Math.max(0, remainingBefore - awarded), credits: await balance(userId), dead: res.dead };
}
