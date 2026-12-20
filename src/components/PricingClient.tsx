"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Minus, Plus } from "@phosphor-icons/react";
import { Button, FieldError } from "@/components/ui";
import {
  FIXED_PLANS,
  PLAN_BY_ID,
  ULTRA_MAX,
  ULTRA_MIN,
  ULTRA_STEP,
  TYPICAL_VIDEO_MINUTES,
  approxVideosFor,
  fmtNum,
  perCredit,
  revisionText,
  ultraPrice,
  type Plan,
  type PlanId,
  usd,
} from "@/lib/plans";

interface CouponInfo {
  code: string;
  kind: "percent" | "fixed" | "sample";
  value: number;
  plans: PlanId[] | null;
  label: string;
}

function discounted(c: CouponInfo | null, planId: PlanId, list: number): number | null {
  if (!c || c.kind === "sample") return null;
  if (c.plans && !c.plans.includes(planId)) return null;
  const cents = list * 100;
  const off = c.kind === "percent" ? Math.round((cents * c.value) / 100) : Math.min(cents, c.value);
  return Math.max(0, cents - off) / 100;
}

const ULTRA_SAMPLES = [100, 300, 500, 1000, 2000, 3000, 4000];

function Features({ p }: { p: Plan }) {
  const videos = p.approxVideos === "your choice" ? "You choose the credits" : `${p.approxVideos[0].toUpperCase()}${p.approxVideos.slice(1)} videos of ${TYPICAL_VIDEO_MINUTES} minutes`;
  return (
    <ul className="plan-list">
      <li>
        <Check weight="bold" size={16} />
        <span>{videos}</span>
      </li>
      <li>
        <Check weight="bold" size={16} />
        <span>{p.concurrent === 1 ? "1 video at a time" : `${p.concurrent} videos at the same time`}</span>
      </li>
      <li>
        <Check weight="bold" size={16} />
        <span>{revisionText(p)}</span>
      </li>
      <li>
        <Check weight="bold" size={16} />
        <span>Clip and stock videos in 6 hours</span>
      </li>
    </ul>
  );
}

export function PricingClient() {
  const [ultra, setUltra] = useState(1000);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<CouponInfo | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [err, setErr] = useState<{ id: PlanId; text: string } | null>(null);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) {
      setCouponMsg({ ok: false, text: "Type a code first, then press Apply." });
      return;
    }
    setChecking(true);
    setCouponMsg(null);
    try {
      const res = await fetch(`/api/coupons/preview?code=${encodeURIComponent(code.trim())}`, { cache: "no-store" });
      const j = (await res.json()) as { coupon?: CouponInfo; error?: string };
      if (!res.ok || !j.coupon) {
        setCoupon(null);
        setCouponMsg({ ok: false, text: j.error || "That code could not be checked. Try again." });
      } else {
        setCoupon(j.coupon);
        if (j.coupon.kind === "sample") {
          setCouponMsg({ ok: true, text: `${j.coupon.label}. This is a sample code: sign in and redeem it on your dashboard.` });
        } else {
          const where = j.coupon.plans ? `Applies to ${j.coupon.plans.map((p) => PLAN_BY_ID[p].name).join(", ")}.` : "Applies to every plan.";
          setCouponMsg({ ok: true, text: `${j.coupon.label} applied. ${where}` });
        }
      }
    } catch {
      setCouponMsg({ ok: false, text: "The code could not be checked. Check your connection and try again." });
    } finally {
      setChecking(false);
    }
  }

  async function buy(planId: PlanId) {
    setBusy(planId);
    setErr(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planId, ultraCredits: planId === "ultra" ? ultra : undefined, coupon: coupon && coupon.kind !== "sample" ? coupon.code : undefined }),
      });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent("/pricing")}`;
        return;
      }
      const j = (await res.json()) as { redirect?: string; error?: string };
      if (!res.ok || !j.redirect) {
        setErr({ id: planId, text: j.error || "Checkout could not start. Try again in a moment." });
        setBusy(null);
        return;
      }
      window.location.href = j.redirect;
    } catch {
      setErr({ id: planId, text: "Checkout could not start. Check your connection and try again." });
      setBusy(null);
    }
  }

  const ultraList = ultraPrice(ultra);
  const ultraNow = discounted(coupon, "ultra", ultraList);
  const ultraPlan = PLAN_BY_ID.ultra;

  return (
    <div>
      <form className="coupon-box" onSubmit={applyCoupon} noValidate style={{ maxWidth: 520, marginBottom: 28 }}>
        <div className="field">
          <label className="label" htmlFor="coupon">
            Coupon code
          </label>
          <input id="coupon" className="input" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Enter a code if you have one" aria-describedby="coupon-msg" />
        </div>
        <Button type="submit" variant="ink" disabled={checking}>
          {checking ? "Checking" : "Apply"}
        </Button>
        <div id="coupon-msg" style={{ gridColumn: "1 / -1" }} aria-live="polite">
          {couponMsg ? <p className={`coupon-note ${couponMsg.ok ? "ok" : "bad"}`}>{couponMsg.text}</p> : null}
        </div>
      </form>

      <div className="plans-grid">
        {FIXED_PLANS.map((p) => {
          const list = p.priceUsd as number;
          const now = discounted(coupon, p.id, list);
          const feature = p.id === "creator-pro";
          const half = p.id === "creator" || p.id === "creator-pro";
          return (
            <article key={p.id} className={`plan-card${feature ? " feature" : ""}${half ? " half" : ""}`} aria-labelledby={`plan-${p.id}`}>
              {p.badge ? <span className="chip chip-lime plan-badge">{p.badge}</span> : null}
              <div>
                <h3 id={`plan-${p.id}`}>{p.name}</h3>
                <p className="price-sub" style={{ marginTop: 4 }}>
                  {p.tagline}
                </p>
              </div>
              <div>
                <div className="price-row">
                  <span className="price-big num">{usd(now ?? list)}</span>
                  {now !== null ? <span className="price-was num">{usd(list)}</span> : null}
                </div>
                <p className="price-sub num" style={{ marginTop: 6 }}>
                  {fmtNum(p.credits as number, 0)} credits, {usd(perCredit(now ?? list, p.credits as number), 2)} per credit
                </p>
              </div>
              <Features p={p} />
              <div className="spacer" />
              <div style={{ display: "grid", gap: 8 }}>
                <Button block variant={feature ? "lime" : "ink"} onClick={() => buy(p.id)} disabled={busy !== null}>
                  {busy === p.id ? "Opening checkout" : `Choose ${p.name}`}
                </Button>
                {err?.id === p.id ? <FieldError>{err.text}</FieldError> : null}
              </div>
            </article>
          );
        })}

        <article id="ultra" className="plan-card wide lime" aria-labelledby="plan-ultra">
          <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <span className="chip plan-badge" style={{ background: "var(--ink)", color: "var(--lime)", borderColor: "var(--ink)" }}>
              {ultraPlan.badge}
            </span>
            <div>
              <h3 id="plan-ultra">{ultraPlan.name}</h3>
              <p className="price-sub" style={{ marginTop: 4 }}>
                {ultraPlan.tagline}
              </p>
            </div>
            <Features p={ultraPlan} />
            <p className="price-sub">
              A third order while 2 are running shows: &quot;You have reached your concurrent limit, you can make 2 concurrent videos.&quot;
            </p>
          </div>

          <div className="ultra-panel">
            <div className="field">
              <label className="label" htmlFor="ultra-range">
                Credits: {fmtNum(ultra, 0)}
              </label>
              <div className="stepper">
                <button type="button" className="step-btn" aria-label={`Remove ${ULTRA_STEP} credits`} disabled={ultra <= ULTRA_MIN} onClick={() => setUltra((v) => Math.max(ULTRA_MIN, v - ULTRA_STEP))}>
                  <Minus size={18} weight="bold" />
                </button>
                <input id="ultra-range" className="slider" type="range" min={ULTRA_MIN} max={ULTRA_MAX} step={ULTRA_STEP} value={ultra} onChange={(e) => setUltra(Number(e.target.value))} aria-valuetext={`${ultra} credits`} />
                <button type="button" className="step-btn" aria-label={`Add ${ULTRA_STEP} credits`} disabled={ultra >= ULTRA_MAX} onClick={() => setUltra((v) => Math.min(ULTRA_MAX, v + ULTRA_STEP))}>
                  <Plus size={18} weight="bold" />
                </button>
              </div>
              <p className="hint num">
                {fmtNum(ULTRA_MIN, 0)} to {fmtNum(ULTRA_MAX, 0)} credits in steps of {ULTRA_STEP}.
              </p>
            </div>

            <div className="ultra-readout" aria-live="polite">
              <div>
                <b className="num">{fmtNum(ultra, 0)}</b>
                <span>credits</span>
              </div>
              <div>
                <b className="num">{usd(ultraNow ?? ultraList)}</b>
                <span>{ultraNow !== null ? `was ${usd(ultraList)}` : "total price"}</span>
              </div>
              <div>
                <b className="num">{usd(perCredit(ultraNow ?? ultraList, ultra), 2)}</b>
                <span>per credit</span>
              </div>
            </div>
            <p className="price-sub num">{fmtNum(approxVideosFor(ultra), 0)}+ videos of {TYPICAL_VIDEO_MINUTES} minutes in mixed style.</p>

            <details>
              <summary style={{ cursor: "pointer", fontWeight: 600, minHeight: 44, display: "flex", alignItems: "center" }}>See the price at other sizes</summary>
              <table className="compare" style={{ marginTop: 8 }}>
                <thead>
                  <tr>
                    <th scope="col">Credits</th>
                    <th scope="col" className="num">
                      Price
                    </th>
                    <th scope="col" className="num">
                      Per credit
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ULTRA_SAMPLES.map((c) => (
                    <tr key={c} className={c === ultra ? "hl" : undefined}>
                      <th scope="row" className="num" style={{ textAlign: "left" }}>
                        {fmtNum(c, 0)}
                      </th>
                      <td className="num">{usd(ultraPrice(c))}</td>
                      <td className="num">{usd(ultraPrice(c) / c, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>

            <div style={{ display: "grid", gap: 8 }}>
              <Button block variant="ink" onClick={() => buy("ultra")} disabled={busy !== null}>
                {busy === "ultra" ? "Opening checkout" : `Choose Creator Ultra, ${fmtNum(ultra, 0)} credits`}
              </Button>
              {err?.id === "ultra" ? <FieldError>{err.text}</FieldError> : null}
            </div>
          </div>
        </article>
      </div>

      <p className="hint" style={{ marginTop: 16 }}>
        Prices are in US dollars. Payment starts after you sign in. <Link href="/legal/refund-policy" className="link">Refund policy</Link>.
      </p>
    </div>
  );
}
