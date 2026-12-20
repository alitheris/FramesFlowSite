"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, CheckCircle, Info, Lock } from "@phosphor-icons/react";
import { LogoMark } from "@/components/site/Logo";
import { QuizCard } from "./QuizCard";
import type { ChatState, ClientMsg, ClientOrder } from "@/lib/chatstate";

const ACTIVE = new Set(["queued", "working", "revision"]);

function useNow(ms = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function TimerCard({ order }: { order: ClientOrder | undefined }) {
  const now = useNow();
  if (!order) return null;
  const active = ACTIVE.has(order.status);
  const left = now === null ? null : order.dueAt - now;
  const total = Math.max(1, order.dueAt - order.createdAt);
  let label = "Delivery countdown";
  let digits = left === null ? "--:--:--" : clock(left);
  let progress = active && left !== null ? Math.min(1, Math.max(0, (total - left) / total)) : 0;
  if (!active) {
    label = order.status === "delivered" ? "Delivered" : "Order closed";
    digits = order.status === "delivered" ? "Ready" : "Closed";
    progress = order.status === "delivered" ? 1 : 0;
  } else if (left !== null && left <= 0) {
    label = "Past target time";
    digits = "Finishing";
    progress = 1;
  }
  return (
    <div className={`cd-card${active ? "" : " is-done"}`}>
      <div className="cd-top">
        <span>{label}</span>
        <span className="cd-code num">{order.code}</span>
      </div>
      <div className="cd-digits num" aria-live="off" role="timer" aria-label={`${label} ${digits}`}>
        {digits}
      </div>
      <div className="cd-track" aria-hidden>
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
      {order.title ? <div className="cd-title">{order.title}</div> : null}
    </div>
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Typing() {
  return (
    <div className="msg cont" aria-label="The assistant is typing" role="status">
      <span className="msg-av" aria-hidden>
        <LogoMark size={28} />
      </span>
      <div className="bub bot typing" aria-hidden>
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function ChatPanel({ initial, firstMessage }: { initial: ChatState; firstMessage: string }) {
  const [state, setState] = useState<ChatState>(initial);
  const [pending, setPending] = useState<ClientMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const firstScroll = useRef(true);

  const router = useRouter();
  const credits = useRef(initial.credits);

  const hasUserMsg = state.messages.some((m) => m.role === "user") || pending.length > 0;

  useEffect(() => setMounted(true), []);

  // The balance beside the chat is rendered on the server, so ask Next to redraw it whenever the balance changes.
  const apply = useCallback(
    (next: ChatState) => {
      setState(next);
      if (next.credits !== credits.current) {
        credits.current = next.credits;
        router.refresh();
        window.dispatchEvent(new Event("ff:credits"));
      }
    },
    [router],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (res.ok) apply((await res.json()) as ChatState);
    } catch {}
  }, [apply]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 6000);
    const onVis = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  // Keep the newest message in view, but only if the reader has not scrolled up.
  useEffect(() => {
    const el = log.current;
    if (!el || !stick.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current ? "auto" : "smooth" });
    firstScroll.current = false;
  }, [state.messages.length, pending.length, busy]);

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setErr("");
    setInput("");
    stick.current = true;
    setPending([{ id: -Date.now(), role: "user", kind: "text", body: t, orderId: null, meta: null, at: Date.now() }]);
    try {
      // A short pause keeps the typing indicator on screen long enough to read, so the reply does not jump in.
      const [res] = await Promise.all([fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: t }) }), sleep(420)]);
      const j = await res.json();
      if (!res.ok) setErr((j as { error?: string }).error || "The message could not be sent. Try again.");
      else apply(j as ChatState);
    } catch {
      setErr("The message could not be sent. Check your connection and try again.");
    } finally {
      setPending([]);
      setBusy(false);
    }
  }

  const orderById = (id: string | null) => (id ? state.orders.find((o) => o.id === id) : undefined);
  const all = [...state.messages, ...pending];

  const hhmm = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const isBotText = (m: ClientMsg | undefined) => !!m && m.role !== "user" && (m.kind === "text" || m.kind === "timer");

  return (
    <section className="chat-panel" aria-label="Order chat">
      <header className="chat-head">
        <LogoMark size={34} />
        <div className="chat-id">
          <strong>Order desk</strong>
          <span>
            <i className="dot" aria-hidden />
            Automated assistant. A person reviews every video.
          </span>
        </div>
        <div className="chat-meta">
          <span className="plan-chip">{state.planName ? `${state.planName} plan` : "No active plan"}</span>
          <Link href="/pricing" className="credit-chip num" aria-label={`${state.credits} credits. Add credits`}>
            {state.credits} credits
          </Link>
        </div>
      </header>

      <div
        className="chat-log"
        ref={log}
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {all.map((m, i) => {
          const prev = all[i - 1];
          const next = all[i + 1];

          if (m.kind === "quiz") {
            if (m.meta?.state === "open") {
              return (
                <div className="msg-wide" key={m.id}>
                  <QuizCard credits={state.credits} onDone={apply} />
                </div>
              );
            }
            const o = orderById((m.meta?.orderId as string) || null);
            return (
              <div className="msg-sys" key={m.id}>
                <CheckCircle size={15} weight="fill" aria-hidden />
                {o ? `Order form sent for ${o.code}` : "Order form closed"}
              </div>
            );
          }

          if (m.kind === "notice" || m.kind === "delivery") {
            const o = m.kind === "delivery" ? orderById(m.orderId) : undefined;
            return (
              <div className="msg-notice" key={m.id}>
                <Info size={18} weight="fill" aria-hidden />
                <div>
                  {m.body}
                  {o ? (
                    <>
                      {"\n"}
                      <Link href={`/orders/${o.code}`} className="link">
                        Open {o.code}
                      </Link>
                    </>
                  ) : null}
                </div>
              </div>
            );
          }

          const mine = m.role === "user";
          const cont = !!prev && (prev.role === "user") === mine && (mine || isBotText(prev));
          const lastOfGroup = !next || (next.role === "user") !== mine || !(mine || isBotText(next));
          return (
            <div className={`msg${mine ? " me" : ""}${cont ? " cont" : ""}`} key={m.id}>
              {!mine ? <span className="msg-av" aria-hidden>{cont ? null : <LogoMark size={28} />}</span> : null}
              <div className="msg-col">
                <div className={`bub ${mine ? "me" : "bot"}`}>{m.body}</div>
                {m.kind === "timer" ? <TimerCard order={orderById(m.orderId)} /> : null}
                {lastOfGroup && mounted && m.id > 0 ? <time className="msg-time">{hhmm(m.at)}</time> : null}
              </div>
            </div>
          );
        })}
        {busy ? <Typing /> : null}
      </div>

      <div className="chat-composer">
        {err ? (
          <p className="form-error" role="alert">
            {err}
          </p>
        ) : null}
        {!hasUserMsg ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(firstMessage);
              }}
              className="composer-row"
            >
              <div className="composer-locked" aria-label="First message, ready to send">
                <Lock size={15} weight="bold" aria-hidden />
                <span>{firstMessage}</span>
              </div>
              <button type="submit" className="send-btn" disabled={busy} aria-label="Send first message">
                <ArrowUp size={20} weight="bold" />
              </button>
            </form>
            <p className="composer-note">The first message is fixed. Send it to open the order form.</p>
          </>
        ) : (
          <>
            <div className="chip-row" role="group" aria-label="Quick messages">
              {[firstMessage, "How much time is left?", "What is my balance?"].map((q) => (
                <button key={q} type="button" className="quick-chip" disabled={busy} onClick={() => void send(q)}>
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="composer-row"
            >
              <label className="sr-only" htmlFor="chat-input">
                Message
              </label>
              <input id="chat-input" className="composer-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about time left, credits or revisions" maxLength={500} autoComplete="off" />
              <button type="submit" className="send-btn" disabled={busy || !input.trim()} aria-label="Send message">
                <ArrowUp size={20} weight="bold" />
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
