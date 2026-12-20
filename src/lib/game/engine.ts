/**
 * Reel Runner: deterministic simulation shared by the browser and the server.
 * The browser plays it live. The server replays the recorded jump ticks to verify the score
 * before any free credit is awarded, so a forged score earns nothing.
 *
 * Units: pixels and ticks. One tick is 1/60 s. Height is measured upward from the film.
 */

export const TICK_HZ = 60;
export const SCORE_DIV = 25; // pixels per point
export const JUMP_V = 11;
export const GRAVITY = 0.55;
export const AIR_TICKS = (2 * JUMP_V) / GRAVITY; // 40 ticks
export const FIRST_GAP = 900;
export const CREDIT_STEP = 5000; // 1 credit per 5000 points

export function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

export const scoreAt = (dist: number) => Math.floor(dist / SCORE_DIV);

/** Forward speed in pixels per tick at a distance. Rises quickly, then flattens. */
export function speedAt(dist: number): number {
  const s = dist / SCORE_DIV;
  return 5.5 + 9.5 * (1 - Math.exp(-s / 4200));
}

/** How far one jump carries the robot at this distance. */
export const jumpDistance = (dist: number) => speedAt(dist) * AIR_TICKS;

/** Gap width as a share of jump distance. Above about 0.9 only a machine could clear it; above 1 no one can. */
function widthRatio(s: number): number {
  if (s < 5000) return lerp(0.22, 0.6, s / 5000);
  if (s < 10000) return lerp(0.6, 0.8, (s - 5000) / 5000);
  return lerp(0.8, 1.1, (s - 10000) / 1000);
}

/** Spacing between cracks as a share of jump distance. */
function spacingRatio(s: number): number {
  if (s < 5000) return lerp(1.6, 0.95, s / 5000);
  if (s < 10000) return lerp(0.95, 0.6, (s - 5000) / 5000);
  return lerp(0.6, 0.35, (s - 10000) / 1000);
}

export interface Gap {
  start: number;
  end: number;
}

export class Game {
  readonly seed: number;
  tick = 0;
  dist = 0;
  h = 0;
  vy = 0;
  grounded = true;
  dead = false;
  gaps: Gap[] = [];
  private rand: () => number;
  private nextStart = FIRST_GAP;

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.rand = mulberry32(this.seed);
    this.ensure(FIRST_GAP + 4000);
  }

  get score(): number {
    return scoreAt(this.dist);
  }

  get speed(): number {
    return speedAt(this.dist);
  }

  /** Generate cracks up to a world position. Depends only on the seed, never on input. */
  ensure(upTo: number) {
    while (this.nextStart < upTo) {
      const s = this.nextStart / SCORE_DIV;
      const J = jumpDistance(this.nextStart);
      const wr = widthRatio(s) * (0.85 + 0.3 * this.rand());
      const w = Math.max(28, Math.min(1.1 * J, wr * J));
      const gap = { start: this.nextStart, end: this.nextStart + w };
      this.gaps.push(gap);
      let sp = spacingRatio(s) * J * (1 + 0.7 * this.rand());
      // From 2500 points on, some cracks come in quick pairs that need a second jump straight after landing.
      if (s > 2500 && this.rand() < 0.2) sp = lerp(0.9, 0.5, s / 10000) * J * (1 + 0.1 * this.rand());
      this.nextStart = gap.end + Math.max(60, sp);
    }
  }

  inGap(x: number): boolean {
    this.ensure(x + 4000);
    // gaps are sorted; scan from the end backwards over a short range
    for (let i = this.gaps.length - 1; i >= 0; i--) {
      const g = this.gaps[i];
      if (g.end <= x) return false;
      if (g.start < x && x < g.end) return true;
    }
    return false;
  }

  /** The next crack whose end is still ahead of the robot. */
  nextGap(): Gap | null {
    this.ensure(this.dist + 4000);
    for (const g of this.gaps) if (g.end > this.dist) return g;
    return null;
  }

  step(jump: boolean): void {
    if (this.dead) return;
    this.tick += 1;
    if (jump && this.grounded) {
      this.grounded = false;
      this.vy = JUMP_V;
    }
    this.dist += speedAt(this.dist);
    this.ensure(this.dist + 4000);
    if (!this.grounded) {
      this.h += this.vy;
      this.vy -= GRAVITY;
      if (this.h <= 0 && this.vy < 0) {
        this.h = 0;
        this.vy = 0;
        this.grounded = true;
      }
    }
    if (this.grounded && this.inGap(this.dist)) this.dead = true;
  }
}

export interface ReplayResult {
  score: number;
  ticks: number;
  dead: boolean;
}

/** Replays recorded jump ticks. A jump tick t means the jump input was down on step t (1 based). */
export function replay(seed: number, jumpTicks: number[], maxTicks: number): ReplayResult {
  const g = new Game(seed);
  const set = new Set(jumpTicks);
  const limit = Math.max(0, Math.min(maxTicks, 60 * 60 * 20));
  while (!g.dead && g.tick < limit) g.step(set.has(g.tick + 1));
  return { score: g.score, ticks: g.tick, dead: g.dead };
}

export function creditsForScore(score: number): number {
  return Math.floor(score / CREDIT_STEP);
}
