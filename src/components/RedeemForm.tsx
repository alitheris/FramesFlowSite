"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, FieldError } from "@/components/ui";

export function RedeemForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    if (!code.trim()) {
      setError("Type a code first, then press Redeem.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/coupons/redeem", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      const j = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !j.ok) setError(j.error || "That code could not be redeemed.");
      else {
        setOk(j.message || "Code redeemed.");
        setCode("");
        router.refresh();
      }
    } catch {
      setError("That code could not be redeemed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: "grid", gap: 10 }}>
      <div className="field">
        <label className="label" htmlFor="redeem-code">
          Free sample or gift code
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <input id="redeem-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? "redeem-e" : undefined} />
          <Button type="submit" variant="ink" disabled={busy}>
            {busy ? "Checking" : "Redeem"}
          </Button>
        </div>
        <FieldError id="redeem-e">{error}</FieldError>
      </div>
      {ok ? (
        <p className="form-ok" role="status">
          {ok}
        </p>
      ) : null}
      <p className="hint">Discount codes are entered on the pricing page when you choose a plan.</p>
    </form>
  );
}
