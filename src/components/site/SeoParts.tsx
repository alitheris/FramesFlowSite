import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import { planFor } from "@/content/seo";
import { fmtNum, quoteCredits, usd, type Mix } from "@/lib/plans";

/** Credit math for one finished video, computed from the real rates so it never drifts from the pricing page. */
export function CreditMath({ minutes, mix }: { minutes: number; mix: Partial<Mix> }) {
  const q = quoteCredits(minutes, mix);
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th scope="col">Style</th>
            <th scope="col">Share</th>
            <th scope="col">Minutes</th>
            <th scope="col">Credits per minute</th>
            <th scope="col">Credits</th>
          </tr>
        </thead>
        <tbody>
          {q.lines.map((l) => (
            <tr key={l.key}>
              <th scope="row">{l.label}</th>
              <td className="num">{l.percent}%</td>
              <td className="num">{fmtNum(l.minutes)}</td>
              <td className="num">{fmtNum(l.rate)}</td>
              <td className="num">{fmtNum(l.credits)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Exact total</th>
            <td />
            <td className="num">{fmtNum(q.minutes)}</td>
            <td />
            <td className="num">{fmtNum(q.raw)}</td>
          </tr>
          <tr>
            <th scope="row">Charged, rounded down</th>
            <td />
            <td />
            <td />
            <td className="num">
              <strong>{q.charged}</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The cheapest way to cover a few videos of a given credit cost. */
export function PlanFit({ charged }: { charged: number }) {
  const rows = [1, 4, 12].map((v) => planFor(v, charged));
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th scope="col">Videos</th>
            <th scope="col">Credits needed</th>
            <th scope="col">Cheapest plan that covers it</th>
            <th scope="col">Plan price</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.videos}>
              <th scope="row">{r.videos}</th>
              <td className="num">{r.credits}</td>
              <td>
                {r.planName}, {r.credits_in_plan} credits
              </td>
              <td className="num">{usd(r.priceUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LinkGrid({ items }: { items: Array<{ href: string; label: string; sub?: string }> }) {
  return (
    <div className="link-grid">
      {items.map((it) => (
        <Link key={it.href} href={it.href}>
          <span style={{ display: "grid", gap: 2 }}>
            <span>{it.label}</span>
            {it.sub ? <small style={{ color: "var(--muted)", fontWeight: 400 }}>{it.sub}</small> : null}
          </span>
          <CaretRight weight="bold" size={16} aria-hidden />
        </Link>
      ))}
    </div>
  );
}

export const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
