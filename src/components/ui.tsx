"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/* ------------------------------------------------------------------
   Button with optional magnetic lean. The button leans toward the
   cursor and the label leans further.
   ------------------------------------------------------------------ */
type Variant = "lime" | "ink" | "paper" | "line" | "danger";

function useMagnet<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const label = el.querySelector<HTMLElement>(".btn-label");
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const near = Math.abs(dx) < r.width / 2 + 40 && Math.abs(dy) < r.height / 2 + 40;
      if (!near) return reset();
      el.dataset.near = "true";
      el.style.setProperty("--mx", `${Math.max(-6, Math.min(6, dx * 0.12)).toFixed(2)}px`);
      el.style.setProperty("--my", `${Math.max(-5, Math.min(5, dy * 0.16)).toFixed(2)}px`);
      label?.style.setProperty("--lx", `${Math.max(-4, Math.min(4, dx * 0.1)).toFixed(2)}px`);
      label?.style.setProperty("--ly", `${Math.max(-3, Math.min(3, dy * 0.12)).toFixed(2)}px`);
    };
    const reset = () => {
      el.dataset.near = "false";
      el.style.setProperty("--mx", "0px");
      el.style.setProperty("--my", "0px");
      label?.style.setProperty("--lx", "0px");
      label?.style.setProperty("--ly", "0px");
    };
    window.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
    };
  }, [enabled]);
  return ref;
}

const cls = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(" ");
const variantClass = (v: Variant) => `btn-${v}`;

export function ButtonLink({
  href,
  children,
  variant = "lime",
  magnetic = false,
  small = false,
  block = false,
  className,
  ...rest
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  magnetic?: boolean;
  small?: boolean;
  block?: boolean;
  className?: string;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const ref = useMagnet<HTMLAnchorElement>(magnetic);
  const external = /^https?:\/\//.test(href) || href.startsWith("mailto:");
  const c = cls("btn", variantClass(variant), magnetic && "btn-magnetic", small && "btn-sm", block && "btn-block", className);
  if (external) {
    return (
      <a ref={ref} href={href} className={c} {...rest}>
        <span className="btn-label">{children}</span>
      </a>
    );
  }
  return (
    <Link ref={ref} href={href} className={c} {...rest}>
      <span className="btn-label">{children}</span>
    </Link>
  );
}

export function Button({
  children,
  variant = "lime",
  magnetic = false,
  small = false,
  block = false,
  className,
  ...rest
}: {
  children: ReactNode;
  variant?: Variant;
  magnetic?: boolean;
  small?: boolean;
  block?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useMagnet<HTMLButtonElement>(magnetic);
  return (
    <button ref={ref} type="button" {...rest} className={cls("btn", variantClass(variant), magnetic && "btn-magnetic", small && "btn-sm", block && "btn-block", className)}>
      <span className="btn-label">{children}</span>
    </button>
  );
}

/* ------------------------------------------------------------------
   Toggle with a stretch and snap on the knob.
   ------------------------------------------------------------------ */
export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id?: string }) {
  const [touched, setTouched] = useState(false);
  return (
    <span className="toggle" data-touched={touched}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => {
          setTouched(true);
          onChange(e.target.checked);
        }}
      />
      <span className="track" aria-hidden />
      <span className="knob" aria-hidden />
    </span>
  );
}

/* ------------------------------------------------------------------
   Hold to confirm. The fill drains back if you let go early.
   ------------------------------------------------------------------ */
export function HoldButton({
  children,
  onConfirm,
  ms = 1200,
  small = true,
  variant = "line",
  title = "Press and hold to confirm",
  disabled,
}: {
  children: ReactNode;
  onConfirm: () => void | Promise<void>;
  ms?: number;
  small?: boolean;
  variant?: Variant;
  title?: string;
  disabled?: boolean;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = () => {
    if (disabled) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      void onConfirm();
    }, ms);
  };
  const stop = () => {
    setHolding(false);
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      data-holding={holding}
      style={{ ["--hold-ms" as string]: `${ms}ms` }}
      className={cls("btn hold", variantClass(variant), small && "btn-sm")}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") stop();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold-fill" aria-hidden />
      <span className="btn-label">{holding ? "Keep holding" : children}</span>
    </button>
  );
}

/* ------------------------------------------------------------------
   Tabs with a pill whose leading edge moves first.
   ------------------------------------------------------------------ */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const prev = useRef<{ l: number; r: number } | null>(null);
  const sync = useCallback(() => {
    const w = wrap.current;
    const p = pill.current;
    if (!w || !p) return;
    const btn = w.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!btn) return;
    const l = btn.offsetLeft;
    const r = w.offsetWidth - (btn.offsetLeft + btn.offsetWidth);
    const old = prev.current;
    const fast = "180ms";
    const slow = "360ms";
    if (old && (old.l !== l || old.r !== r)) {
      const movingRight = l > old.l;
      p.style.transitionDuration = movingRight ? `${slow}, ${fast}` : `${fast}, ${slow}`; // left, right
    } else {
      p.style.transitionDuration = "0ms, 0ms";
    }
    p.style.setProperty("--tl", `${l}px`);
    p.style.setProperty("--tr", `${r}px`);
    prev.current = { l, r };
  }, []);
  useLayoutEffect(sync, [value, sync]);
  useEffect(() => {
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sync]);
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={wrap}>
      <span className="tab-pill" ref={pill} aria-hidden />
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={t.id === value}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            const i = tabs.findIndex((x) => x.id === value);
            if (e.key === "ArrowRight") onChange(tabs[(i + 1) % tabs.length].id);
            if (e.key === "ArrowLeft") onChange(tabs[(i - 1 + tabs.length) % tabs.length].id);
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   Popover that grows out of the button you pressed.
   ------------------------------------------------------------------ */
export function Popover({
  trigger,
  children,
  align = "right",
  label,
  triggerClassName = "btn btn-line btn-sm",
}: {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "left" | "right";
  label: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="pop-wrap" ref={wrap}>
      <button type="button" className={triggerClassName} aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((o) => !o)}>
        {trigger}
      </button>
      <div
        id={id}
        role="menu"
        className="pop"
        data-open={open}
        style={{ top: "calc(100% + 8px)", [align === "right" ? "right" : "left"]: 0, ["--origin" as string]: align === "right" ? "top right" : "top left" }}
      >
        {typeof children === "function" ? children(close) : children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   Modal. The page dims behind it so the focus stays on the dialog.
   ------------------------------------------------------------------ */
export function Modal({ open, onClose, title, children, wide = false, maxWidth }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; maxWidth?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<Element | null>(null);
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      (lastFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [open, onClose]);
  return (
    <>
      <div className="scrim" data-open={open} onClick={onClose} aria-hidden />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="modal" data-open={open} style={wide || maxWidth ? { width: `min(${maxWidth ?? 1040}px, calc(100vw - 32px))`, padding: 12, background: "var(--ink)", color: "var(--paper)" } : undefined}>
        {open ? children : null}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------
   Button that turns into its own progress bar, then pulses to confirm.
   ------------------------------------------------------------------ */
export type ProgressState = "idle" | "busy" | "done";

export function ProgressButton({
  state,
  idleLabel,
  busyLabel = "Sending",
  doneLabel = "Sent",
  disabled,
  disabledReason,
  type = "submit",
  onClick,
}: {
  state: ProgressState;
  idleLabel: ReactNode;
  busyLabel?: string;
  doneLabel?: string;
  disabled?: boolean;
  disabledReason?: string;
  type?: "submit" | "button";
  onClick?: () => void;
}) {
  const reasonId = useId();
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <button
        type={type}
        onClick={onClick}
        disabled={disabled || state !== "idle"}
        aria-describedby={disabled && disabledReason ? reasonId : undefined}
        className={cls("btn btn-lime btn-block progress-btn", state === "done" && "pulse-ok")}
        data-state={state}
      >
        <span className="progress-fill" aria-hidden />
        <span className="btn-label">{state === "idle" ? idleLabel : state === "busy" ? busyLabel : doneLabel}</span>
      </button>
      {disabled && disabledReason ? (
        <span id={reasonId} className="hint">
          {disabledReason}
        </span>
      ) : null}
    </div>
  );
}

/* Small helpers ------------------------------------------------------ */

export function IconSwap({ on, onIcon, offIcon }: { on: boolean; onIcon: ReactNode; offIcon: ReactNode }) {
  return (
    <span className="icon-swap" aria-hidden>
      <span data-on={on}>{onIcon}</span>
      <span data-on={!on}>{offIcon}</span>
    </span>
  );
}

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="field-error" role="alert">
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden style={{ flex: "none", marginTop: 2 }}>
        <circle cx="8" cy="8" r="8" fill="currentColor" />
        <path d="M8 4v5M8 11v1.2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </p>
  );
}
