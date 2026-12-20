"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldError, ProgressButton, type ProgressState } from "@/components/ui";

export function PaidButton({ purchaseId }: { purchaseId: string }) {
  const router = useRouter();
  const [state, setState] = useState<ProgressState>("idle");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    try {
      const res = await fetch(`/api/checkout/${purchaseId}/paid`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ note }) });
      const j = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !j.ok) {
        setError(j.error || "That could not be sent. Try again.");
        setState("idle");
        return;
      }
      setState("done");
      setTimeout(() => router.refresh(), 800);
    } catch {
      setError("That could not be sent. Check your connection and try again.");
      setState("idle");
    }
  }

  return (
    <form onSubmit={submit} className="form-card" noValidate>
      <div className="field">
        <label className="label" htmlFor="pay-note">
          Payment reference (optional)
        </label>
        <input id="pay-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Transaction ID, or the name on the payment" maxLength={500} />
        <FieldError>{error}</FieldError>
      </div>
      <ProgressButton state={state} idleLabel="I have paid" busyLabel="Sending" doneLabel="Thank you" />
    </form>
  );
}
