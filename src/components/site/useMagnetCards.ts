"use client";

import { useEffect, type RefObject } from "react";

/* How far from a card's resting box the pull starts, and how the spring behaves. */
const RADIUS = 130;
const STIFFNESS = 230;
const DAMPING = 24;
const EPS = 0.3;

interface Cell {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Magnetic video cards. Any element inside `wall` marked `data-magnet` is drawn toward the pointer once the
 * pointer comes within RADIUS of the card's resting position, and settles centred under it. The card then
 * follows the pointer with a small lag until the pointer leaves, and springs back home.
 *
 * Positions are read from layout (offsetLeft and friends), which ignores the transforms applied here, so the
 * pull never feeds back on itself. Cards get `data-pull="in"` while attracted and `"out"` while returning;
 * the wall gets `data-pull` while any card is away from home, so CSS can lift them above the hero text.
 * Does nothing on touch screens or when the visitor prefers reduced motion.
 */
export function useMagnetCards(wall: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const root = wall.current;
    if (!root || !enabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cells: Cell[] = Array.from(root.querySelectorAll<HTMLElement>("[data-magnet]")).map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0 }));
    if (cells.length === 0) return;

    const section = root.closest("section") ?? root;
    let px = 0;
    let py = 0;
    let hasPointer = false;
    let inView = true;
    let raf = 0;
    let last = 0;

    const frame = (t: number) => {
      raf = 0;
      const dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016);
      last = t;
      let busy = false;
      let away = false;
      const parent = cells[0].el.offsetParent as HTMLElement | null;
      const pr = parent ? parent.getBoundingClientRect() : null;

      for (const c of cells) {
        const { el } = c;
        let tx = 0;
        let ty = 0;
        let pulled = false;
        if (pr && parent && hasPointer && inView) {
          const w = el.offsetWidth;
          const h = el.offsetHeight;
          const left = pr.left + parent.clientLeft + el.offsetLeft;
          const top = pr.top + parent.clientTop + el.offsetTop;
          const gx = Math.max(left - px, 0, px - (left + w));
          const gy = Math.max(top - py, 0, py - (top + h));
          const d = Math.hypot(gx, gy);
          if (d < RADIUS) {
            /* Full pull inside the inner part of the zone, easing in toward the edge of it. */
            const s = Math.min(1, (1 - d / RADIUS) * 2.4);
            tx = (px - (left + w / 2)) * s;
            ty = (py - (top + h / 2)) * s;
            pulled = true;
          }
        }

        c.vx += ((tx - c.x) * STIFFNESS - c.vx * DAMPING) * dt;
        c.vy += ((ty - c.y) * STIFFNESS - c.vy * DAMPING) * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;

        const atTarget = Math.abs(tx - c.x) < EPS && Math.abs(ty - c.y) < EPS && Math.abs(c.vx) < 4 && Math.abs(c.vy) < 4;
        if (!pulled && atTarget) {
          c.x = c.y = c.vx = c.vy = 0;
          el.style.translate = "";
          delete el.dataset.pull;
        } else {
          el.style.translate = `${c.x.toFixed(2)}px ${c.y.toFixed(2)}px`;
          el.dataset.pull = pulled ? "in" : "out";
          away = true;
          if (!atTarget) busy = true;
        }
      }

      if (away) root.dataset.pull = "true";
      else delete root.dataset.pull;
      if (busy) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      hasPointer = true;
      if (inView) kick();
    };
    const onLeave = () => {
      hasPointer = false;
      kick();
    };
    const onScroll = () => {
      if (hasPointer && inView) kick();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) kick();
      },
      { threshold: 0 },
    );
    io.observe(section);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      for (const c of cells) {
        c.el.style.translate = "";
        delete c.el.dataset.pull;
      }
      delete root.dataset.pull;
    };
  }, [wall, enabled]);
}
