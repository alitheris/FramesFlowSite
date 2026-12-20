"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { Note, useAct } from "./Act";

const MODES = [
  { id: "one", label: "One person" },
  { id: "active", label: "Customers with an active plan" },
  { id: "buyers", label: "Everyone who has paid" },
  { id: "all", label: "All customers who accept updates" },
];

/** Custom email from the admin address. Group sends need a ticked confirmation and show the recipient count first. */
export function EmailComposer({ defaultTo = "" }: { defaultTo?: string }) {
  const { act, busy, note } = useAct();
  const [mode, setMode] = useState("one");
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    setConfirm(false);
    if (mode === "one") {
      setCount(null);
      return;
    }
    let live = true;
    fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "email.count", mode }) })
      .then((r) => r.json())
      .then((j: { count?: number }) => live && setCount(typeof j.count === "number" ? j.count : null))
      .catch(() => live && setCount(null));
    return () => {
      live = false;
    };
  }, [mode]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await act({ action: "email.send", mode, to, subject, body, confirm });
    if (r.ok) {
      setSubject("");
      setBody("");
      setConfirm(false);
    }
  }

  return (
    <form onSubmit={submit} className="adm-form" noValidate>
      <div className="adm-grid-2">
        <div className="field">
          <label className="label" htmlFor="e-mode">
            Send to
          </label>
          <select id="e-mode" className="select" value={mode} onChange={(e) => setMode(e.target.value)}>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        {mode === "one" ? (
          <div className="field">
            <label className="label" htmlFor="e-to">
              Recipient email
            </label>
            <input id="e-to" className="input" type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@example.com" />
          </div>
        ) : (
          <div className="adm-quote">
            <small>Recipients</small>
            <b className="num">{count ?? "..."}</b>
            <span>Blocked users and people who opted out are skipped. At most 500 per send.</span>
          </div>
        )}
      </div>
      <div className="field">
        <label className="label" htmlFor="e-sub">
          Subject
        </label>
        <input id="e-sub" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} />
      </div>
      <div className="field">
        <label className="label" htmlFor="e-body">
          Message
        </label>
        <textarea id="e-body" className="textarea" style={{ minHeight: 180 }} value={body} onChange={(e) => setBody(e.target.value)} maxLength={8000} />
        <p className="hint">Plain text. A blank line starts a new paragraph. The email uses the FramesFlow template and sends from the admin address.</p>
      </div>
      {mode !== "one" ? (
        <label className="adm-check">
          <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> I checked the message and want to send it to {count ?? "this group"} people.
        </label>
      ) : null}
      <div className="adm-form-foot">
        <Button type="submit" variant="lime" disabled={busy || (mode !== "one" && !confirm)}>
          {busy ? "Sending" : "Send email"}
        </Button>
      </div>
      <Note note={note} />
    </form>
  );
}
