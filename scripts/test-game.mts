// Tunes and checks the Reel Runner difficulty with bots. Run: node scripts/test-game.mts
import { Game, AIR_TICKS, jumpDistance, speedAt, creditsForScore, replay } from "../src/lib/game/engine.ts";

function gauss(r: () => number) {
  let u = 0,
    v = 0;
  while (u === 0) u = r();
  while (v === 0) v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Bot aims for the middle of the safe takeoff window, with timing noise in ticks. */
function play(seed: number, sigmaTicks: number, maxTicks = 60 * 60 * 15) {
  const g = new Game(seed);
  const rng = (() => {
    let a = seed ^ 0x9e3779b9;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const jumps: number[] = [];
  let target: { gapStart: number; x: number } | null = null;
  while (!g.dead && g.tick < maxTicks) {
    const gap = g.nextGap();
    let jump = false;
    if (gap && g.grounded) {
      if (!target || target.gapStart !== gap.start) {
        const J = jumpDistance(gap.start - 100);
        const w = gap.end - gap.start;
        const idx = g.gaps.indexOf(gap);
        const nxt = g.gaps[idx + 1];
        const close = nxt && nxt.start - gap.end < 0.95 * J;
        const mid = gap.end - J + (J - w) * (close ? 0.15 : 0.5); // earlier takeoff before a quick pair
        const noise = gauss(rng) * sigmaTicks * speedAt(gap.start);
        target = { gapStart: gap.start, x: Math.min(gap.start - 1, mid + noise) };
      }
      if (g.dist >= target.x) jump = true;
    }
    if (jump) jumps.push(g.tick + 1);
    g.step(jump);
  }
  return { score: g.score, ticks: g.tick, jumps, dead: g.dead };
}

const runs = 300;
console.log("AIR_TICKS", AIR_TICKS, "speed@0", speedAt(0).toFixed(2), "speed@5000pts", speedAt(5000 * 25).toFixed(2), "speed@10000pts", speedAt(10000 * 25).toFixed(2));
for (const sigma of [0, 1.5, 2.5, 3.5, 5]) {
  const scores: number[] = [];
  for (let i = 1; i <= runs; i++) scores.push(play(i * 7919, sigma).score);
  scores.sort((a, b) => a - b);
  const p = (x: number) => ((scores.filter((s) => s >= x).length / runs) * 100).toFixed(1);
  console.log(`sigma ${sigma}: median ${scores[runs >> 1]}  p90 ${scores[Math.floor(runs * 0.9)]}  max ${scores[runs - 1]}  reach1000 ${p(1000)}%  reach2500 ${p(2500)}%  reach5000 ${p(5000)}%  reach10000 ${p(10000)}%  reach12000 ${p(12000)}%`);
}

// Replay must reproduce the live result exactly.
const live = play(424242, 2);
const rep = replay(424242, live.jumps, live.ticks);
console.log("replay matches live:", rep.score === live.score && rep.dead === live.dead, live.score, rep.score, "minutes", (live.ticks / 3600).toFixed(1));
console.log("credits at 4999/5000/9999/10000/15000:", [4999, 5000, 9999, 10000, 15000].map(creditsForScore).join(","));
const perfect = play(1, 0);
console.log("perfect bot score", perfect.score, "minutes", (perfect.ticks / 3600).toFixed(1));
