"use client";

import { useMemo, useState } from "react";
import { CREDIT_RATES, FIXED_PLANS, STYLE_LABEL, deliveryHours, fmtNum, normalizeMix, quoteCredits, type Mix, type StyleKey } from "@/lib/plans";

const KEYS: StyleKey[] = ["clips", "stock", "anim2d", "anim3d"];

export function CreditCalculator() {
  const [minutes, setMinutes] = useState(10);
  const [raw, setRaw] = useState<Mix>({ clips: 50, stock: 10, anim2d: 10, anim3d: 30 });

  const mix = useMemo(() => normalizeMix(raw), [raw]);
  const quote = useMemo(() => quoteCredits(minutes, mix), [minutes, mix]);
  const hours = deliveryHours(mix);
  const total = KEYS.reduce((a, k) => a + raw[k], 0);

  return (
    <div className="calc-grid">
      <form className="form-card" style={{ maxWidth: "none" }} onSubmit={(e) => e.preventDefault()} aria-label="Credit calculator">
        <div className="field">
          <label className="label" htmlFor="calc-min">
            Finished video length, in minutes
          </label>
          <input
            id="calc-min"
            className="input num"
            type="number"
            inputMode="decimal"
            min={1}
            max={120}
            step={0.5}
            value={minutes}
            onChange={(e) => setMinutes(Math.min(120, Math.max(1, Number(e.target.value) || 1)))}
          />
        </div>

        <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 6 }}>
          <legend className="label" style={{ marginBottom: 6 }}>
            Balance of styles
          </legend>
          {KEYS.map((k) => (
            <div className="mix-row" key={k}>
              <label htmlFor={`mix-${k}`}>{STYLE_LABEL[k]}</label>
              <input id={`mix-${k}`} className="slider" type="range" min={0} max={100} step={5} value={raw[k]} onChange={(e) => setRaw((m) => ({ ...m, [k]: Number(e.target.value) }))} aria-valuetext={`${mix[k]} percent`} />
              <output htmlFor={`mix-${k}`} className="num">
                {mix[k]}%
              </output>
            </div>
          ))}
          <p className="hint">
            {total === 100 ? "The shares add up to 100%." : `The sliders add up to ${total}. They are scaled to 100% automatically.`}
          </p>
        </fieldset>
      </form>

      <div className="receipt" aria-live="polite">
        <h3 style={{ fontSize: "1.1rem" }}>Estimate for {fmtNum(quote.minutes, 1)} minutes</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {quote.lines.map((l) => (
            <div className="receipt-line" key={l.key}>
              <span>
                {STYLE_LABEL[l.key]}: {fmtNum(l.minutes)} min at {fmtNum(CREDIT_RATES[l.key])}
              </span>
              <span>{fmtNum(l.credits, 4)}</span>
            </div>
          ))}
        </div>
        <div className="receipt-total">
          <div className="receipt-line">
            <span>Exact total</span>
            <span>{fmtNum(quote.raw, 4)}</span>
          </div>
          <div className="receipt-line">
            <span>
              <strong>Credits deducted</strong> (rounded down)
            </span>
            <b className="num">{quote.charged}</b>
          </div>
          <div className="receipt-line">
            <span>Delivery window</span>
            <span>{hours} hours</span>
          </div>
        </div>
        <div style={{ display: "grid", gap: 4 }}>
          <p className="label" style={{ marginBottom: 2 }}>
            Videos like this per plan
          </p>
          {FIXED_PLANS.map((p) => (
            <div className="receipt-line" key={p.id}>
              <span>
                {p.name} ({p.credits} credits)
              </span>
              <span>{Math.floor((p.credits as number) / quote.charged)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
