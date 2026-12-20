"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldError, ProgressButton, type ProgressState } from "@/components/ui";

export function RevisionForm({ orderId, summary, allowed, reason }: { orderId: string; summary: string; allowed: boolean; reason?: string }) {
  const router = useRouter();
  const [state, setState] = useState<ProgressState>("idle");
  const [note, setNote] = useState("");
  const [links, setLinks] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (note.trim().length < 10) {
      setError("Describe what to change in at least 10 characters. Timestamps help, for example: at 02:10 replace the map.");
      return;
    }
    setState("busy");
    try {
      const res = await fetch(`/api/orders/${orderId}/revision`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ note, links }) });
      const j = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !j.ok) {
        setError(j.error || "The revision could not be sent. Try again.");
        setState("idle");
        return;
      }
      setState("done");
      setTimeout(() => router.refresh(), 700);
    } catch {
      setError("The revision could not be sent. Check your connection and try again.");
      setState("idle");
    }
  }

  return (
    <form onSubmit={submit} noValidate className="form-card wide" style={{ maxWidth: "none" }}>
      <p className="hint">{summary}</p>
      <div className="field">
        <label className="label" htmlFor="rev-note">
          What should change
        </label>
        <textarea id="rev-note" className="textarea" rows={5} value={note} onChange={(e) => setNote(e.target.value)} disabled={!allowed} maxLength={3000} aria-invalid={!!error} aria-describedby={error ? "rev-e" : undefined} />
        <FieldError id="rev-e">{error}</FieldError>
      </div>
      <div className="field">
        <label className="label" htmlFor="rev-links">
          New links or files (optional)
        </label>
        <input id="rev-links" className="input" value={links} onChange={(e) => setLinks(e.target.value)} disabled={!allowed} placeholder="Source files were deleted 2 hours after delivery, so add any new links here" maxLength={1500} />
      </div>
      <ProgressButton state={state} idleLabel="Request revision" busyLabel="Sending" doneLabel="Revision requested" disabled={!allowed} disabledReason={reason} />
    </form>
  );
}
