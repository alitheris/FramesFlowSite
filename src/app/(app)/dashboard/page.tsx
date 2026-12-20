import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { RedeemForm } from "@/components/RedeemForm";
import { StatusChip } from "@/components/StatusChip";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { balance, LEDGER_LABEL } from "@/lib/credits";
import { background } from "@/lib/background";
import { activeOrders, effectivePlan, runPurge, userOrders } from "@/lib/orders";
import { PLAN_BY_ID, concurrencyLimit, revisionRule, revisionText, usd } from "@/lib/plans";
import { pageMeta } from "@/lib/seo";
import { fmtDate } from "@/lib/util";
import type { Purchase } from "@/lib/payments";

export const metadata = pageMeta({ title: "Dashboard", description: "Your FramesFlow credits, orders and plan.", path: "/dashboard", noindex: true });
export const dynamic = "force-dynamic";

interface LedgerRow {
  id: number;
  delta: number;
  kind: string;
  note: string | null;
  created_at: number;
}

export default async function Dashboard() {
  const user = await requireUser("/dashboard");
  background(runPurge());
  const [credits, orders, active, ledger, purchases] = await Promise.all([
    balance(user.id),
    userOrders(user.id),
    activeOrders(user.id),
    all<LedgerRow>("SELECT id, delta, kind, note, created_at FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT 12", [user.id]),
    all<Purchase>("SELECT * FROM purchases WHERE user_id = ? ORDER BY created_at DESC LIMIT 5", [user.id]),
  ]);
  const plan = effectivePlan(user);
  const planInfo = plan ? PLAN_BY_ID[plan] : null;
  const limit = concurrencyLimit(plan);
  const rev = revisionRule(plan);

  return (
    <div className="app-wrap">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 style={{ fontSize: "clamp(1.6rem, 1.3rem + 1vw, 2.2rem)", marginTop: 8 }}>{user.name ? `Hello, ${user.name.split(" ")[0]}` : "Your account"}</h1>
          <p className="hint">{user.email}</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <ButtonLink href="/order" magnetic>
            Start a video
          </ButtonLink>
          <ButtonLink href="/pricing" variant="line">
            Add credits
          </ButtonLink>
        </div>
      </div>

      <div className="dash-grid">
        <section className="panel" aria-label="Credits">
          <h2>Credits</h2>
          <p className="big-num num">{credits}</p>
          <p className="hint">
            {active.length ? `${active.length} video${active.length === 1 ? "" : "s"} in progress. ` : ""}Credits for an order are held when you submit and settled at delivery.
          </p>
        </section>
        <section className="panel" aria-label="Plan">
          <h2>Plan</h2>
          <p className="big-num" style={{ fontSize: "1.8rem" }}>
            {planInfo ? planInfo.name : "No active plan"}
          </p>
          <p className="hint num">
            {planInfo && user.plan_until ? `Active until ${fmtDate(user.plan_until)}. ` : "Buy credits to start a plan. "}
            {limit} video{limit === 1 ? "" : "s"} at a time. {rev.per === "none" ? "No revisions without a plan." : revisionText({ revisions: { per: rev.per, count: rev.count } })}.
          </p>
          {limit < 2 ? (
            <Link href="/pricing#ultra" className="link-arrow">
              Run 2 videos at once with Creator Ultra
            </Link>
          ) : null}
        </section>
        <section className="panel" aria-label="Redeem a code">
          <h2>Redeem a code</h2>
          <RedeemForm />
          <p className="hint">
            Videos made with free credits carry the Made with FramesFlow badge. <Link href="/free-sample" className="link">See how the free sample works</Link>.
          </p>
        </section>
      </div>

      <section className="panel" aria-labelledby="orders-h">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <h2 id="orders-h">Your orders</h2>
          <Link href="/order" className="link-arrow">
            New order
          </Link>
        </div>
        {orders.length === 0 ? (
          <div className="empty-state" style={{ border: 0, padding: 0 }}>
            <p style={{ color: "var(--muted)", maxWidth: "58ch" }}>
              No orders yet. Open the order chat, press send on the first message and fill in the short form. You can earn your first credits in the game above the chat if you have none.
            </p>
            <div>
              <ButtonLink href="/order">Open the order chat</ButtonLink>
            </div>
          </div>
        ) : (
          <div>
            {orders.slice(0, 10).map((o) => (
              <Link key={o.id} href={`/orders/${o.code}`} className="order-row">
                <span>
                  <strong>{o.title}</strong>
                  <small className="num">{o.code}</small>
                </span>
                <StatusChip status={o.status} urgent={!!o.urgent} />
                <small className="when num">{fmtDate(o.created_at)}</small>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="two-col" style={{ alignItems: "start" }}>
        <section className="panel" aria-labelledby="ledger-h">
          <h2 id="ledger-h">Credit history</h2>
          {ledger.length === 0 ? (
            <p className="hint">Nothing yet. Purchases, free credits and orders show up here.</p>
          ) : (
            <div className="table-wrap">
              <table className="compare">
                <caption className="sr-only">Recent credit movements</caption>
                <thead>
                  <tr>
                    <th scope="col">What</th>
                    <th scope="col" className="num">
                      Credits
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((l) => (
                    <tr key={l.id}>
                      <td>
                        {LEDGER_LABEL[l.kind] ?? l.kind}
                        <br />
                        <small className="num" style={{ color: "var(--muted)" }}>
                          {fmtDate(l.created_at)}
                        </small>
                      </td>
                      <td className="num" style={{ color: l.delta < 0 ? "var(--fg)" : "var(--ok)" }}>
                        {l.delta > 0 ? "+" : ""}
                        {l.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="panel" aria-labelledby="purch-h">
          <h2 id="purch-h">Purchases</h2>
          {purchases.length === 0 ? (
            <p className="hint">
              No purchases yet. <Link href="/pricing" className="link">See the plans</Link>.
            </p>
          ) : (
            <div>
              {purchases.map((p) => (
                <div key={p.id} className="order-row" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
                  <span>
                    <strong>
                      {PLAN_BY_ID[p.plan_id]?.name ?? p.plan_id}: {p.credits} credits
                    </strong>
                    <small className="num">
                      {usd(p.amount_cents / 100, 2)} | {fmtDate(p.created_at)}
                    </small>
                  </span>
                  {p.status === "pending" ? (
                    <Link href={`/checkout/${p.id}`} className="link-arrow">
                      Finish payment
                    </Link>
                  ) : (
                    <span className={`status ${p.status === "paid" ? "status-delivered" : "status-cancelled"}`}>{p.status}</span>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="hint">
            Need a refund? <Link href="/refund" className="link">Send a request</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
