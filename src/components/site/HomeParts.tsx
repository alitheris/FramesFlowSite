"use client";

import { Play } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CustomPlayer } from "../CustomPlayer";
import { Modal, Tabs } from "../ui";
import type { WorkItem } from "@/content/work";

/** Hero player with a tab pill to switch samples. */
export function HeroStage({ items }: { items: WorkItem[] }) {
  const [id, setId] = useState(items[0].id);
  const cur = items.find((i) => i.id === id) ?? items[0];
  return (
    <div className="stage">
      <div className="frame raise wipe-in" style={{ ["--d" as string]: "250ms" }}>
        <CustomPlayer youtubeId={cur.youtubeId} title={cur.title} />
      </div>
      <div className="stage-tabs fade-up" style={{ ["--d" as string]: "700ms" }}>
        <Tabs label="Choose a sample" value={id} onChange={setId} tabs={items.map((i, n) => ({ id: i.id, label: `Sample ${n + 1}` }))} />
        <span className="step-note">Starts without sound. Use the sound button to listen.</span>
      </div>
    </div>
  );
}

/** Horizontal rail with drag scrolling and a rubber band at the ends. Opens a player in a dimmed dialog. */
export function WorkRail({ items }: { items: WorkItem[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean; active: boolean }>({ x: 0, left: 0, moved: false, active: false });
  const [open, setOpen] = useState<WorkItem | null>(null);

  const rubber = (x: number) => {
    const dim = 220;
    return (1 - 1 / ((x * 0.55) / dim + 1)) * dim;
  };

  useEffect(() => {
    const el = rail.current;
    const inn = inner.current;
    if (!el || !inn) return;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      drag.current = { x: e.clientX, left: el.scrollLeft, moved: false, active: true };
      el.setPointerCapture(e.pointerId);
      el.dataset.drag = "true";
      inn.style.transition = "none";
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 5) d.moved = true;
      const want = d.left - dx;
      const max = el.scrollWidth - el.clientWidth;
      if (want < 0) {
        el.scrollLeft = 0;
        inn.style.transform = `translateX(${rubber(-want)}px)`;
      } else if (want > max) {
        el.scrollLeft = max;
        inn.style.transform = `translateX(${-rubber(want - max)}px)`;
      } else {
        el.scrollLeft = want;
        inn.style.transform = "";
      }
    };
    const up = () => {
      if (!drag.current.active) return;
      drag.current.active = false;
      el.dataset.drag = "false";
      inn.style.transition = "transform 520ms cubic-bezier(0.23, 1, 0.32, 1)";
      inn.style.transform = "";
      setTimeout(() => (drag.current.moved = false), 0);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <>
      <div className="rail mask-x" ref={rail} role="list" aria-label="Work samples">
        <div className="rail-inner" ref={inner}>
          {items.map((it) => (
            <button
              key={it.id}
              role="listitem"
              type="button"
              className="work-card"
              onClick={() => {
                if (!drag.current.moved) setOpen(it);
              }}
              aria-label={`Play ${it.title}`}
            >
              <span className="work-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${it.youtubeId}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" draggable={false} />
                <span className="work-play" aria-hidden>
                  <Play weight="fill" size={20} />
                </span>
              </span>
              <span className="work-meta">
                <span>{it.title}</span>
                <span>{it.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? "Video"} wide>
        {open ? (
          <div className="frame" style={{ border: 0, padding: 0, background: "none" }}>
            <CustomPlayer youtubeId={open.youtubeId} title={open.title} controlsAlways />
          </div>
        ) : null}
      </Modal>
    </>
  );
}

/** A static copy of the order chat with a live countdown, so visitors see the product. */
export function ChatPreview() {
  const [left, setLeft] = useState(5 * 3600 + 59 * 60 + 41);
  useEffect(() => {
    const t = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 6 * 3600)), 1000);
    return () => clearInterval(t);
  }, []);
  const p = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  return (
    <div className="appview" aria-label="Preview of the order chat">
      <div className="appview-top">
        <span>FramesFlow assistant</span>
        <span>order FF-7K2M9Q</span>
      </div>
      <div className="appview-body">
        <div className="bubble bot">Hi, I take your order and track your timer. Press send to start your first video.</div>
        <div className="bubble me">I want to make a video</div>
        <div className="bubble bot">Great. Fill in the details below. I need a topic, the length, your voiceover link and the mix of footage you want.</div>
        <div className="bubble bot">Thanks for submitting everything. Your timer has started.</div>
        <div className="timer-card">
          <span className="timer-label">Delivery countdown</span>
          <span className="timer-digits num">
            {p(h)}:{p(m)}:{p(s)}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Adds data-in once the element scrolls into view. Used for the one scroll moment on the page. */
export function InView({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className} data-in={on}>
      {children}
    </div>
  );
}
