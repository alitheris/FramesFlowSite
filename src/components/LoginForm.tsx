"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "@phosphor-icons/react";
import { Button, FieldError, ProgressButton, type ProgressState } from "@/components/ui";

export function LoginForm({ next, googleOn, devHint }: { next: string; googleOn: boolean; devHint: boolean }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [state, setState] = useState<ProgressState>("idle");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [devCode, setDevCode] = useState("");
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === 2) codeRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setState("busy");
    try {
      const res = await fetch("/api/auth/otp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const j = (await res.json()) as { ok?: boolean; error?: string; devCode?: string };
      if (!res.ok || !j.ok) {
        setError(j.error || "The code could not be sent. Try again in a minute.");
        setState("idle");
        return;
      }
      setDevCode(j.devCode ?? "");
      setState("idle");
      setStep(2);
      setCooldown(30);
    } catch {
      setError("The code could not be sent. Check your connection and try again.");
      setState("idle");
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setState("busy");
    try {
      const res = await fetch("/api/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, code, next }) });
      const j = (await res.json()) as { ok?: boolean; next?: string; error?: string };
      if (!res.ok || !j.ok) {
        setError(j.error || "That code did not work. Try again.");
        setState("idle");
        return;
      }
      setState("done");
      window.location.href = j.next || "/dashboard";
    } catch {
      setError("Sign in failed. Check your connection and try again.");
      setState("idle");
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {googleOn ? (
        <>
          <a className="btn btn-line btn-block" href={`/api/auth/google?next=${encodeURIComponent(next)}`}>
            <span className="btn-label" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
                <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z" />
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
              </svg>
              Continue with Google
            </span>
          </a>
          <div className="or-line">or use your email</div>
        </>
      ) : null}

      {step === 1 ? (
        <form onSubmit={sendCode} noValidate style={{ display: "grid", gap: 14 }}>
          <p className="hint num">Step 1 of 2</p>
          <div className="field">
            <label className="label" htmlFor="l-email">
              Email address
            </label>
            <input id="l-email" className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "l-err" : undefined} required />
            <FieldError id="l-err">{error}</FieldError>
          </div>
          <ProgressButton state={state} idleLabel="Email me a code" busyLabel="Sending code" />
          <p className="hint">We send a 6 digit code. There is no password.</p>
        </form>
      ) : (
        <form onSubmit={verify} noValidate style={{ display: "grid", gap: 14 }}>
          <p className="hint num">Step 2 of 2</p>
          <div className="field">
            <label className="label" htmlFor="l-code">
              6 digit code sent to {email}
            </label>
            <input
              id="l-code"
              ref={codeRef}
              className="input code-input num"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              aria-invalid={!!error}
              aria-describedby={error ? "l-err2" : undefined}
              placeholder="000000"
            />
            <FieldError id="l-err2">{error}</FieldError>
          </div>
          <ProgressButton state={state} idleLabel="Sign in" busyLabel="Checking" doneLabel="Signed in" disabled={code.length !== 6} disabledReason="Enter all 6 digits to continue." />
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" className="link" style={{ background: "none", border: 0, padding: 0, display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44 }} onClick={() => { setStep(1); setCode(""); setError(""); }}>
              <ArrowLeft size={14} weight="bold" /> Use another email
            </button>
            <Button variant="line" small onClick={() => sendCode()} disabled={cooldown > 0 || state === "busy"}>
              {cooldown > 0 ? `Send again in ${cooldown}s` : "Send a new code"}
            </Button>
          </div>
          {devHint ? (
            <p className="hint num" data-testid="dev-code">
              {devCode ? `Local test mode, no email is sent. Your code is ${devCode}.` : "Local test mode: no email is sent."}
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
}
