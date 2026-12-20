"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { CREDIT_STEP, Game, JUMP_V, SCORE_DIV, TICK_HZ, type Gap } from "@/lib/game/engine";
import { GAME_DAILY_CAP, GAME_IMPOSSIBLE_AFTER } from "@/lib/game/rules";

/*
 * Reel Runner. A small robot rolls along a video timeline and jumps the cuts between clips.
 * The rules live in lib/game/engine.ts and are replayed by the server before any credit is awarded.
 * This file only draws and reads input: the simulation steps at a fixed 60 Hz and the picture is
 * interpolated between steps, so motion stays smooth at any screen refresh rate.
 */

type Phase = "idle" | "playing" | "paused" | "over";

// Stage geometry in CSS pixels.
const H = 168;
const GROUND = 104; // top of the video lane
const LANE = 18; // height of the video lane
const AUDIO_Y = GROUND + LANE + 9; // top of the audio lane
const RULER_Y = 20;
const KX = 0.32; // CSS pixels per world pixel along the track
const KY = 0.46; // CSS pixels per world pixel of jump height (visual only, the rules never read it)
const WHEEL = 8;
const ROBOT = 1.15; // drawing scale of the robot
const RX = 62; // robot x position

// Palette.
const BG = "#17200e";
const CLIP = "#2c3f1b";
const CLIP_LINE = "rgba(208, 249, 102, 0.5)";
const LIME = "#d0f966";
const INK = "#0b1006";
const PAPER = "#fdfdfd";

const STEP_MS = 1000 / TICK_HZ;

interface Particle {
  wx: number;
  ox: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Frame {
  w: number;
  dist: number;
  h: number;
  vy: number;
  grounded: boolean;
  overGap: boolean;
  dead: boolean;
  deadT: number;
  landT: number;
  liftT: number;
  t: number;
  mono: string;
  gaps: Gap[];
  particles: Particle[];
}

const hash = (n: number) => {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function drawScene(ctx: CanvasRenderingContext2D, f: Frame) {
  const { w, dist } = f;
  const sx = (wx: number) => RX + (wx - dist) * KX;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, H);

  // Ruler with a tick every 100 world pixels.
  const tickStep = 100;
  const first = Math.floor((dist - RX / KX) / tickStep) * tickStep;
  ctx.fillStyle = "rgba(253, 253, 253, 0.1)";
  ctx.fillRect(0, RULER_Y, w, 1);
  for (let x = first; sx(x) < w + 4; x += tickStep) {
    const px = Math.round(sx(x));
    const major = Math.round(x / tickStep) % 5 === 0;
    ctx.fillStyle = major ? "rgba(253, 253, 253, 0.3)" : "rgba(253, 253, 253, 0.14)";
    ctx.fillRect(px, RULER_Y + 1, 1, major ? 8 : 4);
  }

  // Playhead.
  ctx.fillStyle = "rgba(208, 249, 102, 0.16)";
  ctx.fillRect(RX, RULER_Y, 1, AUDIO_Y + 16 - RULER_Y);

  // Credit milestones scroll in from the right.
  for (const [score, label] of [[CREDIT_STEP, "1 CREDIT"], [CREDIT_STEP * 2, "2 CREDITS"]] as const) {
    const px = Math.round(sx(score * SCORE_DIV));
    if (px < -80 || px > w + 4) continue;
    ctx.fillStyle = LIME;
    ctx.fillRect(px, RULER_Y, 1, AUDIO_Y + 16 - RULER_Y);
    rrect(ctx, px + 1, RULER_Y + 6, label.length * 5.6 + 10, 14, 3);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = `600 8.5px ${f.mono}`;
    ctx.textBaseline = "middle";
    ctx.fillText(label, px + 6, RULER_Y + 13.5);
  }

  // Audio lane: the sound carries on under every cut.
  const wstep = 4 / KX;
  const a0 = Math.floor((dist - RX / KX) / wstep) - 1;
  ctx.fillStyle = "rgba(253, 253, 253, 0.1)";
  for (let i = a0; sx(i * wstep) < w + 4; i++) {
    const hgt = 2 + ((hash(i) + hash(i + 1)) / 2) * 12;
    ctx.fillRect(Math.round(sx(i * wstep)), AUDIO_Y + 8 - hgt / 2, 2, hgt);
  }

  // A robot that has fallen is drawn behind the clips so the film edge hides it.
  if (f.dead) drawRobot(ctx, f);

  // Video lane. Clips run between the cuts.
  const left = dist - RX / KX - 20;
  const right = dist + (w - RX) / KX + 20;
  let cursor = left;
  const segs: Array<[number, number, boolean, boolean]> = [];
  for (const gap of f.gaps) {
    if (gap.end < left) continue;
    if (gap.start > right) break;
    if (gap.start > cursor) segs.push([cursor, gap.start, cursor !== left, true]);
    cursor = Math.max(cursor, gap.end);
  }
  if (cursor < right) segs.push([cursor, right, cursor !== left, false]);
  for (const [a, b, cutL, cutR] of segs) {
    const x1 = Math.round(sx(a));
    const x2 = Math.round(sx(b));
    ctx.fillStyle = CLIP;
    rrect(ctx, x1, GROUND, x2 - x1, LANE, [cutL ? 4 : 0, cutR ? 4 : 0, cutR ? 4 : 0, cutL ? 4 : 0]);
    ctx.fill();
    ctx.fillStyle = CLIP_LINE;
    ctx.fillRect(x1 + (cutL ? 3 : 0), GROUND, x2 - x1 - (cutL ? 3 : 0) - (cutR ? 3 : 0), 1);
    // Frame marks inside the clip, anchored to the track so they slide with it.
    ctx.fillStyle = "rgba(2, 2, 2, 0.22)";
    const fstep = 24 / KX;
    for (let k = Math.ceil(a / fstep); k * fstep < b; k++) {
      const px = Math.round(sx(k * fstep));
      if (px > x1 + 4 && px < x2 - 4) ctx.fillRect(px, GROUND + 5, 1, LANE - 9);
    }
  }

  if (!f.dead) {
    // Ground shadow, only where there is film under the robot.
    if (!f.overGap) {
      const lift = Math.min(1, (f.h * KY) / 50);
      ctx.fillStyle = `rgba(2, 2, 2, ${0.38 * (1 - lift * 0.7)})`;
      ctx.beginPath();
      ctx.ellipse(RX, GROUND + 2, 10 * (1 - lift * 0.4), 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRobot(ctx, f);
  }

  // Dust.
  for (const p of f.particles) {
    ctx.fillStyle = `rgba(208, 249, 102, ${Math.max(0, p.life) * 0.55})`;
    ctx.beginPath();
    ctx.arc(sx(p.wx) + p.ox, p.y, 1.8 * Math.max(0.2, p.life), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRobot(ctx: CanvasRenderingContext2D, f: Frame) {
  let yc = GROUND - WHEEL - f.h * KY; // wheel centre
  let lean = 0;
  let alpha = 1;
  if (f.dead) {
    yc += f.deadT * f.deadT * 0.2;
    lean = Math.min(1.1, f.deadT * 0.03);
    alpha = Math.max(0, 1 - Math.max(0, f.deadT - 16) / 22);
  } else if (!f.grounded) {
    lean = (-f.vy / JUMP_V) * 0.1;
  }
  // Squash on landing, stretch on take-off and in the air.
  const sy = (1 - 0.15 * f.landT) * (1 + 0.14 * f.liftT) * (f.grounded ? 1 : 1 + 0.05 * Math.abs(f.vy / JUMP_V));
  const sxs = 1 / Math.sqrt(sy);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(RX, yc + WHEEL); // pivot at the bottom of the wheel
  ctx.scale(sxs * ROBOT, sy * ROBOT);
  ctx.rotate(lean);

  // Wheel.
  ctx.translate(0, -WHEEL);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, WHEEL, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = LIME;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, WHEEL - 1, 0, Math.PI * 2);
  ctx.stroke();
  const spin = (f.dist * KX) / WHEEL;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (WHEEL - 3), Math.sin(a) * (WHEEL - 3));
    ctx.stroke();
  }
  ctx.fillStyle = LIME;
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, WHEEL);

  // Torso, a touch of bob while rolling.
  const bob = f.grounded && !f.dead ? Math.sin(f.dist * KX * 0.32) * 0.7 : 0;
  ctx.translate(0, bob);
  const top = -2 * WHEEL - 15;
  ctx.fillStyle = LIME;
  rrect(ctx, -10, top, 20, 18, 6);
  ctx.fill();
  ctx.fillStyle = BG;
  rrect(ctx, -7, top + 4, 14, 8, 3);
  ctx.fill();
  // Eyes blink for a moment every few seconds.
  const blink = f.t % 3300 < 110 ? 0.15 : 1;
  ctx.fillStyle = PAPER;
  for (const ex of [-3, 3]) {
    ctx.beginPath();
    ctx.ellipse(ex, top + 8, 1.5, 1.5 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Antenna.
  ctx.strokeStyle = LIME;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(2, top - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2, top - 7, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

const fmt = (n: number) => n.toLocaleString("en-US");

export function ReelRunner() {
  const router = useRouter();
  const card = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scoreEl = useRef<HTMLElement>(null);
  const bestEl = useRef<HTMLElement>(null);
  const meterEl = useRef<HTMLSpanElement>(null);
  const nextEl = useRef<HTMLSpanElement>(null);

  const [open, setOpen] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [finalScore, setFinalScore] = useState(0);
  const [msg, setMsg] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  // Mutable game state lives in refs so the animation loop never re-renders React.
  const run = useRef<{ id: string; seed: number } | null>(null);
  const game = useRef<Game | null>(null);
  const jumps = useRef<number[]>([]);
  const buffer = useRef(0); // ticks left in which a pressed jump stays queued
  const phaseRef = useRef<Phase>("idle");
  const sentCheckpoints = useRef(new Set<number>());
  const view = useRef({ w: 300, dpr: 1 });
  const prev = useRef({ dist: 0, h: 0 });
  const fx = useRef({ deadT: 0, landT: 0, liftT: 0, demo: 0, particles: [] as Particle[] });
  const raf = useRef(0);
  const last = useRef(0);
  const acc = useRef(0);
  const best = useRef(0);
  const lastScore = useRef(-1);
  const mono = useRef("ui-monospace, Consolas, monospace");

  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const fetchRun = useCallback(async () => {
    try {
      const res = await fetch("/api/game/start", { method: "POST" });
      if (!res.ok) return false;
      const j = (await res.json()) as { runId: string; seed: number; remaining: number };
      run.current = { id: j.runId, seed: j.seed };
      setRemaining(j.remaining);
      setReady(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ff-game-open");
      setOpen(stored === "1" ? true : stored === "0" ? false : window.innerWidth >= 1024);
      best.current = Number(localStorage.getItem("ff-game-best") || 0);
    } catch {}
    if (bestEl.current) bestEl.current.textContent = fmt(best.current);
    // Canvas text cannot read CSS variables, so resolve the site's mono font once.
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-jbmono").trim();
    if (fam) mono.current = `${fam}, ui-monospace, monospace`;
    void fetchRun();
  }, [fetchRun]);

  // The readout is only in the page while the card is open, so fill in the saved best each time it appears.
  useEffect(() => {
    if (open && bestEl.current) bestEl.current.textContent = fmt(best.current);
  }, [open]);

  const send = useCallback(
    async (final: boolean) => {
      const g = game.current;
      const r = run.current;
      if (!g || !r) return;
      try {
        const res = await fetch("/api/game/finish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ runId: r.id, jumps: jumps.current, ticks: g.tick, final }) });
        const j = (await res.json()) as { awarded?: number; remaining?: number; credits?: number; error?: string; score?: number };
        if (!res.ok) {
          if (final) setMsg(j.error || "The score could not be checked.");
          return;
        }
        if (typeof j.remaining === "number") setRemaining(j.remaining);
        if (j.awarded && j.awarded > 0) {
          setMsg(`+${j.awarded} free credit${j.awarded === 1 ? "" : "s"} added to your balance.`);
          router.refresh();
          window.dispatchEvent(new Event("ff:credits"));
        } else if (final && (j.score ?? 0) >= CREDIT_STEP && j.remaining === 0) setMsg("Daily free credit limit reached. You can keep playing for fun.");
      } catch {
        if (final) setMsg("The score could not be sent. Check your connection.");
      }
    },
    [router],
  );

  const resize = useCallback(() => {
    const el = stage.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const w = Math.max(220, Math.floor(el.clientWidth));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    view.current = { w, dpr };
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(H * dpr);
  }, []);

  useEffect(() => {
    resize();
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [resize, open]);

  const updateHud = useCallback((score: number) => {
    if (score === lastScore.current) return;
    lastScore.current = score;
    if (scoreEl.current) scoreEl.current.textContent = fmt(score);
    const nextCp = score < CREDIT_STEP ? CREDIT_STEP : score < CREDIT_STEP * 2 ? CREDIT_STEP * 2 : null;
    const base = score < CREDIT_STEP ? 0 : CREDIT_STEP;
    if (meterEl.current) meterEl.current.style.transform = `scaleX(${nextCp ? Math.min(1, (score - base) / (nextCp - base)) : 1})`;
    if (nextEl.current) nextEl.current.textContent = nextCp ? `${fmt(nextCp - score)} points to the next credit` : `Past ${fmt(GAME_IMPOSSIBLE_AFTER)} the cuts are wider than any jump`;
  }, []);

  const pause = useCallback(() => {
    if (phaseRef.current === "playing") setPhaseBoth("paused");
  }, [setPhaseBoth]);

  const loop = useCallback(
    (t: number) => {
      raf.current = requestAnimationFrame(loop);
      const cv = canvas.current;
      const dt = Math.min(100, t - last.current);
      last.current = t;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const g = game.current;
      const p = phaseRef.current;
      const f = fx.current;
      const k = dt / (1000 / 60); // frames elapsed, for the visual effects
      let alpha = 1;

      if (g && p === "playing") {
        acc.current += dt;
        let n = 0;
        while (acc.current >= STEP_MS && n < 5 && !g.dead) {
          acc.current -= STEP_MS;
          n += 1;
          prev.current = { dist: g.dist, h: g.h };
          const wasGrounded = g.grounded;
          const want = buffer.current > 0;
          if (want) {
            // The input is recorded on the exact tick the engine receives it, so the server replays the same run.
            jumps.current.push(g.tick + 1);
            if (g.grounded) buffer.current = 0;
            else buffer.current -= 1;
          }
          g.step(want);
          if (wasGrounded && !g.grounded) {
            f.liftT = 1;
            for (let i = 0; i < 4; i++) f.particles.push({ wx: g.dist, ox: -2 - i * 2, y: GROUND - 1, vx: -0.5 - Math.random() * 0.6, vy: -0.25 - Math.random() * 0.3, life: 1 });
          } else if (!wasGrounded && g.grounded) {
            f.landT = 1;
            for (let i = 0; i < 5; i++) f.particles.push({ wx: g.dist, ox: (i - 2) * 2, y: GROUND - 1, vx: (i - 2) * 0.35, vy: -0.3 - Math.random() * 0.4, life: 1 });
          }
        }
        if (n === 5) acc.current %= STEP_MS;
        alpha = g.dead ? 1 : acc.current / STEP_MS;
        updateHud(g.score);
        for (const cp of [CREDIT_STEP, CREDIT_STEP * 2]) {
          if (g.score >= cp && !sentCheckpoints.current.has(cp) && !g.dead) {
            sentCheckpoints.current.add(cp);
            void send(false);
          }
        }
        if (g.dead) {
          f.deadT = 0;
          setFinalScore(g.score);
          setPhaseBoth("over");
          if (g.score > best.current) {
            best.current = g.score;
            if (bestEl.current) bestEl.current.textContent = fmt(best.current);
            try {
              localStorage.setItem("ff-game-best", String(best.current));
            } catch {}
          }
          void send(true).then(() => void fetchRun());
        }
      } else if (g && p === "over") {
        f.deadT += k;
      } else if (!g || p === "idle") {
        f.demo += 2.2 * k; // slow scroll behind the start overlay
      }

      f.landT = Math.max(0, f.landT - dt / 150);
      f.liftT = Math.max(0, f.liftT - dt / 130);
      for (const q of f.particles) {
        q.ox += q.vx * k;
        q.y += q.vy * k;
        q.vy += 0.03 * k;
        q.life -= 0.035 * k;
      }
      f.particles = f.particles.filter((q) => q.life > 0);

      const { w, dpr } = view.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const live = g && p !== "idle";
      const dist = live ? prev.current.dist + (g.dist - prev.current.dist) * alpha : f.demo;
      const h = live ? prev.current.h + (g.h - prev.current.h) * alpha : 0;
      drawScene(ctx, {
        w,
        dist,
        h,
        vy: live ? g.vy : 0,
        grounded: live ? g.grounded : true,
        overGap: live ? g.inGap(g.dist) : false,
        dead: !!live && g.dead,
        deadT: f.deadT,
        landT: f.landT,
        liftT: f.liftT,
        t,
        mono: mono.current,
        gaps: live ? g.gaps : [],
        particles: f.particles,
      });
    },
    [fetchRun, send, setPhaseBoth, updateHud],
  );

  useEffect(() => {
    raf.current = requestAnimationFrame((t) => {
      last.current = t;
      loop(t);
    });
    return () => cancelAnimationFrame(raf.current);
  }, [loop]);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p === "idle" || p === "over") {
      if (!run.current || !ready) return;
      game.current = new Game(run.current.seed);
      jumps.current = [];
      buffer.current = 0;
      sentCheckpoints.current = new Set();
      prev.current = { dist: 0, h: 0 };
      fx.current = { ...fx.current, deadT: 0, landT: 0, liftT: 0, particles: [] };
      acc.current = 0;
      lastScore.current = -1;
      updateHud(0);
      setMsg("");
      setReady(false);
      setPhaseBoth("playing");
      return;
    }
    if (p === "paused") {
      last.current = performance.now();
      acc.current = 0;
      setPhaseBoth("playing");
      return;
    }
    buffer.current = 6;
  }, [ready, setPhaseBoth, updateHud]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp" && e.code !== "KeyW") return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (!open) return;
      const p = phaseRef.current;
      // Idle and finished states only listen while focus is inside the game, so Space still scrolls and clicks elsewhere.
      if ((p === "idle" || p === "over") && !card.current?.contains(document.activeElement)) return;
      if (el && el.tagName === "BUTTON" && p !== "playing" && p !== "paused") return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, open]);

  // The run pauses when the player looks away, scrolls the game out of view or starts typing.
  useEffect(() => {
    const onVis = () => {
      last.current = performance.now();
      if (document.hidden) pause();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) pause();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", pause);
    document.addEventListener("focusin", onFocusIn);
    let io: IntersectionObserver | null = null;
    if (card.current && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(([entry]) => {
        if (entry && entry.intersectionRatio < 0.4) pause();
      }, { threshold: [0, 0.4, 1] });
      io.observe(card.current);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", pause);
      document.removeEventListener("focusin", onFocusIn);
      io?.disconnect();
    };
  }, [pause]);

  const toggle = () => {
    if (open) pause();
    setOpen((o) => {
      try {
        localStorage.setItem("ff-game-open", o ? "0" : "1");
      } catch {}
      return !o;
    });
  };

  return (
    <section className="side-card rr" ref={card} aria-label="Reel Runner, earn free credits">
      <header className="rr-head">
        <div>
          <h2>Earn free credits</h2>
          <p>
            Reel Runner. {fmt(CREDIT_STEP)} points is 1 credit, {fmt(GAME_IMPOSSIBLE_AFTER)} is 2. Up to {GAME_DAILY_CAP} a day.
          </p>
        </div>
        <button type="button" className="rr-toggle" onClick={toggle} aria-expanded={open} aria-controls="rr-body" aria-label={open ? "Hide the game" : "Show the game"}>
          <CaretDown size={16} weight="bold" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms var(--ease-out)" }} />
        </button>
      </header>
      {open ? (
        <div id="rr-body">
          <div className="rr-screen">
            <div className="rr-hud" aria-hidden>
              <span>
                <small>Score</small>
                <b ref={scoreEl} className="num">
                  0
                </b>
              </span>
              <span style={{ textAlign: "right" }}>
                <small>Best</small>
                <b ref={bestEl} className="num">
                  0
                </b>
              </span>
            </div>
            <div
              className="rr-stage"
              ref={stage}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest("button")) return;
                e.preventDefault();
                press();
              }}
            >
              <canvas ref={canvas} role="img" aria-label="A small robot rolling along a video timeline. Press space or tap to jump over the cuts between clips." />
              {phase !== "playing" ? (
                <div className="rr-overlay">
                  <p className="rr-title">{phase === "over" ? "Cut." : phase === "paused" ? "Paused" : "Reel Runner"}</p>
                  {phase === "over" ? <p className="rr-sub num">You scored {fmt(finalScore)}</p> : <p className="rr-sub">Jump the cuts. Space, arrow up or tap.</p>}
                  <button type="button" className="btn btn-lime btn-sm" onClick={press} disabled={phase !== "paused" && !ready}>
                    <span className="btn-label">{phase === "paused" ? "Resume" : phase === "over" ? "Play again" : ready ? "Play" : "Loading"}</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          <div className="rr-foot" aria-live="polite">
            <div className="rr-meter" aria-hidden>
              <span ref={meterEl} />
            </div>
            <p className="num">
              <span ref={nextEl}>{fmt(CREDIT_STEP)} points to the next credit</span>
              {remaining !== null ? <> &middot; {remaining} of {GAME_DAILY_CAP} daily credits left</> : null}
            </p>
            {msg ? <p className="rr-msg">{msg}</p> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
