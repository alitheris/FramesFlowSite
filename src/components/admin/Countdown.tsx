"use client";

import { useEffect, useState } from "react";

function clock(ms: number): string {
  const s = Math.floor(Math.abs(ms) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(h)}:${p(m)}:${p(sec)}`;
}

/** Live time left (or overdue) for an active order. Renders a dash until mounted so the server and client markup match. */
export function Countdown({ dueAt, active }: { dueAt: number; active: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!active) return <span className="num">Closed</span>;
  if (now === null) return <span className="num">--:--:--</span>;
  const left = dueAt - now;
  return (
    <span className={`num adm-count${left < 0 ? " late" : left < 3_600_000 ? " soon" : ""}`}>
      {left < 0 ? `Overdue ${clock(left)}` : clock(left)}
    </span>
  );
}
