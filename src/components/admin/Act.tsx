"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui";

type Reply = { ok?: boolean; message?: string; error?: string; [k: string]: unknown };
type Variant = "lime" | "ink" | "paper" | "line" | "danger";

/** Posts one admin action, shows the answer, and redraws the page on success. */
export function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const act = useCallback(
    async (body: Record<string, unknown>): Promise<Reply> => {
      setBusy(true);
      setNote(null);
      try {
        const res = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const j = (await res.json().catch(() => ({}))) as Reply;
        const good = res.ok && j.ok !== false;
        setNote({ ok: good, text: (good ? j.message : j.error) || (good ? "Done." : "The action failed. Try again.") });
        if (good) router.refresh();
        return { ...j, ok: good };
      } catch {
        setNote({ ok: false, text: "The request did not reach the server. Check your connection and try again." });
        return { ok: false };
      } finally {
        setBusy(false);
      }
    },
    [router],
  );
  return { act, busy, note, clear: () => setNote(null) };
}

export function Note({ note }: { note: { ok: boolean; text: string } | null }) {
  if (!note) return null;
  return (
    <p className={note.ok ? "form-ok" : "form-error"} role={note.ok ? "status" : "alert"}>
      {note.text}
    </p>
  );
}

/**
 * A form that posts its fields as one action. Inputs use plain `name` attributes. A name ending in [] collects
 * every checked value into an array. A checked checkbox without a value becomes true.
 */
export function ActForm({
  action,
  base,
  submit,
  children,
  resetOnOk = false,
  variant = "ink",
  className,
}: {
  action: string;
  base?: Record<string, unknown>;
  submit: string;
  children: ReactNode;
  resetOnOk?: boolean;
  variant?: Variant;
  className?: string;
}) {
  const { act, busy, note } = useAct();
  const form = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { action, ...base };
    for (const [k, v] of fd.entries()) {
      if (typeof v !== "string") continue;
      if (k.endsWith("[]")) {
        const key = k.slice(0, -2);
        body[key] = [...((body[key] as string[]) ?? []), v];
      } else body[k] = v === "on" ? true : v;
    }
    const r = await act(body);
    if (r.ok && resetOnOk) form.current?.reset();
  }

  return (
    <form ref={form} onSubmit={onSubmit} className={className ?? "adm-form"} noValidate>
      {children}
      <div className="adm-form-foot">
        <Button type="submit" variant={variant} small disabled={busy}>
          {busy ? "Working" : submit}
        </Button>
      </div>
      <Note note={note} />
    </form>
  );
}

/** A button that runs one action. `confirm` makes the first click arm it and the second click run it. */
export function ActButton({
  body,
  children,
  variant = "line",
  confirm,
  small = true,
  onResult,
}: {
  body: Record<string, unknown>;
  children: ReactNode;
  variant?: Variant;
  confirm?: string;
  small?: boolean;
  onResult?: (r: Reply) => void;
}) {
  const { act, busy, note } = useAct();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function click() {
    if (confirm && !armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    const r = await act(body);
    onResult?.(r);
  }

  return (
    <span className="adm-act">
      <Button variant={armed ? "danger" : variant} small={small} onClick={click} disabled={busy}>
        {busy ? "Working" : armed ? confirm : children}
      </Button>
      {note ? (
        <span className={note.ok ? "adm-act-ok" : "adm-act-err"} role={note.ok ? "status" : "alert"}>
          {note.text}
        </span>
      ) : null}
    </span>
  );
}
