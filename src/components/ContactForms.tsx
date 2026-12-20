"use client";

import { useState } from "react";
import { FieldError, ProgressButton, type ProgressState } from "@/components/ui";

type Errors = Record<string, string>;

async function post(url: string, body: object): Promise<{ ok: boolean; errors?: Errors; error?: string }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = (await res.json()) as { ok?: boolean; errors?: Errors; error?: string };
    return { ok: !!j.ok, errors: j.errors, error: j.error };
  } catch {
    return { ok: false, error: "The message could not be sent. Check your connection and try again." };
  }
}

export function ContactForm({ email }: { email: string }) {
  const [state, setState] = useState<ProgressState>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("busy");
    setErrors({});
    setFormError("");
    const r = await post("/api/contact", Object.fromEntries(fd.entries()));
    if (r.ok) {
      setState("done");
      return;
    }
    setState("idle");
    setErrors(r.errors || {});
    setFormError(r.error || "");
  }

  if (state === "done") {
    return (
      <div className="callout form-ok" role="status">
        <h3>Message sent</h3>
        <p>
          Thank you. A person reads every message and replies by email. If you are waiting on an order, the timer on your order page is the fastest way to see where it stands. You can also write to {email}.
        </p>
      </div>
    );
  }

  return (
    <form className="form-card" onSubmit={submit} noValidate>
      <div className="row-2">
        <div className="field">
          <label className="label" htmlFor="c-name">
            Name
          </label>
          <input id="c-name" name="name" className="input" autoComplete="name" />
        </div>
        <div className="field">
          <label className="label" htmlFor="c-email">
            Email
          </label>
          <input id="c-email" name="email" type="email" className="input" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={errors.email ? "c-email-e" : undefined} />
          <FieldError id="c-email-e">{errors.email}</FieldError>
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor="c-subject">
          Subject
        </label>
        <input id="c-subject" name="subject" className="input" />
      </div>
      <div className="field">
        <label className="label" htmlFor="c-message">
          Message
        </label>
        <textarea id="c-message" name="message" className="textarea" rows={6} required aria-invalid={!!errors.message} aria-describedby={errors.message ? "c-message-e" : undefined} />
        <FieldError id="c-message-e">{errors.message}</FieldError>
      </div>
      <div aria-hidden style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {formError ? <p className="form-error" role="alert">{formError}</p> : null}
      <ProgressButton state={state} idleLabel="Send message" busyLabel="Sending" doneLabel="Sent" />
    </form>
  );
}

const REASON_OPTIONS = [
  ["unused", "I want a refund for unused credits"],
  ["late", "My video was delivered after the delivery window"],
  ["quality", "The video does not match my brief"],
  ["duplicate", "I was charged twice"],
  ["other", "Something else"],
] as const;

export function RefundForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, setState] = useState<ProgressState>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("busy");
    setErrors({});
    setFormError("");
    const r = await post("/api/refund", Object.fromEntries(fd.entries()));
    if (r.ok) {
      setState("done");
      return;
    }
    setState("idle");
    setErrors(r.errors || {});
    setFormError(r.error || "");
  }

  if (state === "done") {
    return (
      <div className="callout form-ok" role="status">
        <h3>Request received</h3>
        <p>A person will review it and reply by email. We aim to answer within 3 business days.</p>
      </div>
    );
  }

  return (
    <form className="form-card" onSubmit={submit} noValidate>
      <div className="field">
        <label className="label" htmlFor="r-email">
          Email on your account
        </label>
        <input id="r-email" name="email" type="email" defaultValue={defaultEmail} className="input" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={errors.email ? "r-email-e" : undefined} />
        <FieldError id="r-email-e">{errors.email}</FieldError>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 8 }} aria-describedby={errors.reason ? "r-reason-e" : undefined}>
        <legend className="label" style={{ marginBottom: 6 }}>
          Reason
        </legend>
        {REASON_OPTIONS.map(([v, t]) => (
          <label className="opt" key={v}>
            <input type="radio" name="reason" value={v} />
            <span>{t}</span>
          </label>
        ))}
        <FieldError id="r-reason-e">{errors.reason}</FieldError>
      </fieldset>
      <div className="field">
        <label className="label" htmlFor="r-order">
          Order code (optional)
        </label>
        <input id="r-order" name="order" className="input" placeholder="FF-XXXXXX" autoCapitalize="characters" />
      </div>
      <div className="field">
        <label className="label" htmlFor="r-details">
          What happened
        </label>
        <textarea id="r-details" name="details" className="textarea" rows={5} required aria-invalid={!!errors.details} aria-describedby={errors.details ? "r-details-e" : undefined} />
        <FieldError id="r-details-e">{errors.details}</FieldError>
      </div>
      <div aria-hidden style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {formError ? <p className="form-error" role="alert">{formError}</p> : null}
      <ProgressButton state={state} idleLabel="Send refund request" busyLabel="Sending" doneLabel="Sent" />
    </form>
  );
}
