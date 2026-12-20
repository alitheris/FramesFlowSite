"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, FieldError, ProgressButton, type ProgressState } from "@/components/ui";
import { CREDIT_RATES, deliveryHours, fmtNum, quoteCredits } from "@/lib/plans";
import { KUKULABS_URL } from "@/lib/links";
import type { ChatState } from "@/lib/chatstate";

type Draft = {
  title: string;
  minutes: string;
  scriptUrl: string;
  voiceUrl: string;
  refUrl: string;
  notes: string;
  clips: number;
  stock: number;
  anim: number;
  d3: number; // share of animation that is 3D, 0 to 100
};

const EMPTY: Draft = { title: "", minutes: "8", scriptUrl: "", voiceUrl: "", refUrl: "", notes: "", clips: 60, stock: 20, anim: 20, d3: 50 };
const KEY = "ff-quiz-draft-v1";

type Errors = Partial<Record<"title" | "minutes" | "scriptUrl" | "voiceUrl" | "refUrl" | "notes" | "mix" | "form", string>>;

const STEP_OF: Record<string, 1 | 2 | 3> = { title: 1, minutes: 1, scriptUrl: 1, voiceUrl: 1, refUrl: 2, notes: 2, mix: 3, form: 3 };

const isUrl = (s: string) => {
  try {
    const u = new URL(s.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

/** Moves one slider and shares the rest between the other two in proportion. */
function rebalance(d: Draft, key: "clips" | "stock" | "anim", value: number): Draft {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const others = (["clips", "stock", "anim"] as const).filter((k) => k !== key);
  const rest = 100 - v;
  const sum = others.reduce((a, k) => a + d[k], 0);
  const out: Draft = { ...d, [key]: v };
  if (sum <= 0) {
    out[others[0]] = Math.round(rest / 2);
    out[others[1]] = rest - out[others[0]];
  } else {
    out[others[0]] = Math.round((d[others[0]] / sum) * rest);
    out[others[1]] = rest - out[others[0]];
  }
  return out;
}

export function QuizCard({ credits, onDone }: { credits: number; onDone: (s: ChatState) => void }) {
  const [d, setD] = useState<Draft>(EMPTY);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<ProgressState>("idle");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setD({ ...EMPTY, ...(JSON.parse(saved) as Partial<Draft>) });
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(d));
    } catch {}
  }, [d]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined, form: undefined }));
  };

  const mix = useMemo(() => {
    const a3 = Math.round((d.anim * d.d3) / 100);
    return { clips: d.clips, stock: d.stock, anim2d: d.anim - a3, anim3d: a3 };
  }, [d.clips, d.stock, d.anim, d.d3]);
  const minutes = Math.min(120, Math.max(1, Number(d.minutes) || 1));
  const quote = useMemo(() => quoteCredits(minutes, mix), [minutes, mix]);
  const hours = deliveryHours(mix);
  const short = quote.charged - credits;

  function validate(s: 1 | 2 | 3): Errors {
    const e: Errors = {};
    if (s === 1) {
      if (d.title.trim().length < 3) e.title = "Write a topic or title of at least 3 characters, for example: The fall of Constantinople.";
      const m = Number(d.minutes);
      if (!Number.isFinite(m) || m < 1 || m > 120) e.minutes = "Enter the video length in minutes, between 1 and 120.";
      if (!isUrl(d.voiceUrl)) e.voiceUrl = "Paste a link to your voiceover that starts with https://. Set sharing to anyone with the link can view.";
      if (d.scriptUrl.trim() && !isUrl(d.scriptUrl)) e.scriptUrl = "That script link does not look right. Paste a full link that starts with https://, or leave it empty.";
    }
    if (s === 2 && d.refUrl.trim() && !isUrl(d.refUrl)) e.refUrl = "That reference link does not look right. Paste a full link, for example https://youtube.com/watch?v=...";
    return e;
  }

  function next() {
    const e = validate(step);
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setStep((s) => (s < 3 ? ((s + 1) as 2 | 3) : s));
  }

  async function submit() {
    for (const s of [1, 2] as const) {
      const e = validate(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    setState("busy");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: d.title, minutes, scriptUrl: d.scriptUrl, voiceUrl: d.voiceUrl, refUrl: d.refUrl, notes: d.notes, mix }),
      });
      const j = (await res.json()) as { ok?: boolean; errors?: Errors; error?: string; state?: ChatState };
      if (!res.ok || !j.ok || !j.state) {
        const errs = j.errors || { form: j.error || "The order could not be sent. Try again." };
        setErrors(errs);
        const first = Object.keys(errs)[0];
        if (first && errs && first !== "form") setStep(STEP_OF[first] ?? 3);
        setState("idle");
        return;
      }
      try {
        sessionStorage.removeItem(KEY);
      } catch {}
      setState("done");
      setTimeout(() => onDone(j.state as ChatState), 500);
    } catch {
      setErrors({ form: "The order could not be sent. Check your connection and try again." });
      setState("idle");
    }
  }

  const reason = short > 0 ? `This video needs ${quote.charged} credits and your balance is ${credits}. Shorten it, shift the mix toward stock, or add credits.` : undefined;

  return (
    <section className="quiz-card" aria-label="Order form">
      <header className="quiz-head">
        <strong>Order form</strong>
        <span className="num" aria-live="polite">
          Step {step} of 3
        </span>
      </header>
      <div className="quiz-bar" aria-hidden>
        <span style={{ width: `${(step / 3) * 100}%` }} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) next();
          else if (!reason) void submit();
        }}
        noValidate
        className="quiz-body"
      >
        {step === 1 ? (
          <div className="quiz-step" key="s1">
            <div className="field">
              <label className="label" htmlFor="q-title">
                Title or topic
              </label>
              <input id="q-title" className="input" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="The fall of Constantinople" aria-invalid={!!errors.title} aria-describedby={errors.title ? "q-title-e" : undefined} maxLength={160} />
              <FieldError id="q-title-e">{errors.title}</FieldError>
            </div>
            <div className="field">
              <label className="label" htmlFor="q-min">
                Finished length in minutes
              </label>
              <input id="q-min" className="input num" inputMode="decimal" value={d.minutes} onChange={(e) => set("minutes", e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={!!errors.minutes} aria-describedby={errors.minutes ? "q-min-e" : undefined} />
              <FieldError id="q-min-e">{errors.minutes}</FieldError>
            </div>
            <div className="field">
              <label className="label" htmlFor="q-voice">
                Voiceover link
              </label>
              <input id="q-voice" className="input" type="url" value={d.voiceUrl} onChange={(e) => set("voiceUrl", e.target.value)} placeholder="https://drive.google.com/file/..." aria-invalid={!!errors.voiceUrl} aria-describedby={errors.voiceUrl ? "q-voice-e" : undefined} />
              <FieldError id="q-voice-e">{errors.voiceUrl}</FieldError>
              <p className="hint">
                No voiceover yet? Make one at <a className="link" href={KUKULABS_URL} target="_blank" rel="noopener noreferrer">KukuLabs</a>, then paste the link here.
              </p>
            </div>
            <div className="field">
              <label className="label" htmlFor="q-script">
                Script link (optional)
              </label>
              <input id="q-script" className="input" type="url" value={d.scriptUrl} onChange={(e) => set("scriptUrl", e.target.value)} placeholder="https://docs.google.com/document/..." aria-invalid={!!errors.scriptUrl} aria-describedby={errors.scriptUrl ? "q-script-e" : undefined} />
              <FieldError id="q-script-e">{errors.scriptUrl}</FieldError>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="quiz-step" key="s2">
            <div className="field">
              <label className="label" htmlFor="q-ref">
                Reference video (optional)
              </label>
              <input id="q-ref" className="input" type="url" value={d.refUrl} onChange={(e) => set("refUrl", e.target.value)} placeholder="https://youtube.com/watch?v=..." aria-invalid={!!errors.refUrl} aria-describedby={errors.refUrl ? "q-ref-e" : "q-ref-h"} />
              <p id="q-ref-h" className="hint">
                A video whose pacing or look you like.
              </p>
              <FieldError id="q-ref-e">{errors.refUrl}</FieldError>
            </div>
            <div className="field">
              <label className="label" htmlFor="q-notes">
                Additional notes (optional)
              </label>
              <textarea id="q-notes" className="textarea" rows={6} value={d.notes} onChange={(e) => set("notes", e.target.value)} maxLength={3000} placeholder="Brand colours as hex codes, links to a brand PDF or logo files, things to avoid, specific scenes you want." aria-describedby="q-notes-h" />
              <p id="q-notes-h" className="hint">
                Add brand colours and paste links to any PDFs or brand guides here. These notes are deleted 2 hours after delivery.
              </p>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="quiz-step" key="s3">
            <fieldset className="quiz-mix">
              <legend className="label">Balance of footage</legend>
              {(
                [
                  ["clips", "YouTube clips"],
                  ["stock", "Stock footage"],
                  ["anim", "Animation"],
                ] as const
              ).map(([k, label]) => (
                <div className="mix-row" key={k}>
                  <label htmlFor={`q-${k}`}>{label}</label>
                  <input id={`q-${k}`} type="range" className="slider" min={0} max={100} step={5} value={d[k]} onChange={(e) => setD((p) => rebalance(p, k, Number(e.target.value)))} aria-valuetext={`${d[k]} percent`} />
                  <output htmlFor={`q-${k}`} className="num">
                    {d[k]}%
                  </output>
                </div>
              ))}
              {d.anim > 0 ? (
                <div className="mix-row">
                  <label htmlFor="q-d3">2D to 3D</label>
                  <input id="q-d3" type="range" className="slider" min={0} max={100} step={10} value={d.d3} onChange={(e) => set("d3", Number(e.target.value))} aria-valuetext={`${100 - d.d3} percent 2D, ${d.d3} percent 3D`} />
                  <output htmlFor="q-d3" className="num">
                    {100 - d.d3}/{d.d3}
                  </output>
                </div>
              ) : null}
              <FieldError>{errors.mix}</FieldError>
            </fieldset>

            <div className="quiz-receipt" aria-live="polite">
              <div className="receipt-line">
                <span>
                  {fmtNum(minutes, 1)} min: clips {mix.clips}%, stock {mix.stock}%, 2D {mix.anim2d}%, 3D {mix.anim3d}%
                </span>
                <span />
              </div>
              <div className="receipt-line">
                <span>Exact credits</span>
                <span>{fmtNum(quote.raw, 4)}</span>
              </div>
              <div className="receipt-line">
                <strong>Credits held (rounded down)</strong>
                <strong className="num">{quote.charged}</strong>
              </div>
              <div className="receipt-line">
                <span>Delivery window</span>
                <span>{hours} hours</span>
              </div>
              <div className="receipt-line">
                <span>Your balance</span>
                <span className="num">{credits}</span>
              </div>
              <p className="hint">
                Rates per minute: stock {CREDIT_RATES.stock}, clips {CREDIT_RATES.clips}, 2D {CREDIT_RATES.anim2d}, 3D {CREDIT_RATES.anim3d}. <Link href="/credits" className="link" target="_blank">How credits work</Link>
              </p>
            </div>
            {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
          </div>
        ) : null}

        <div className="quiz-actions">
          <Button variant="line" onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2) : s))} disabled={step === 1 || state !== "idle"} aria-label="Go back one step">
            Back
          </Button>
          <div className="quiz-primary">
            {step < 3 ? (
              <Button type="submit" block variant="lime">
                Next
              </Button>
            ) : (
              <ProgressButton state={state} idleLabel="Submit order" busyLabel="Sending" doneLabel="Order sent" disabled={!!reason} disabledReason={reason} />
            )}
          </div>
        </div>
        {short > 0 && step === 3 ? (
          <p className="hint">
            <Link href="/pricing" className="link">Add credits</Link>
          </p>
        ) : null}
      </form>
    </section>
  );
}
