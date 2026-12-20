import Link from "next/link";
import { Card, Empty, Head, money } from "@/components/admin/Bits";
import { Countdown } from "@/components/admin/Countdown";
import { StatusChip } from "@/components/StatusChip";
import { badges, daySeries, dashboard, listOrders, adminPurchases } from "@/lib/admin";
import { fmtNum } from "@/lib/plans";
import { loginStats, trafficStats, visitSeries } from "@/lib/visits";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview" };

function Bars({ values, label, kind, format }: { values: Array<{ day: string; v: number }>; label: string; kind: "ord" | "rev"; format: (n: number) => string }) {
  const max = Math.max(1, ...values.map((x) => x.v));
  return (
    <figure style={{ margin: 0 }}>
      <div className="adm-bars" role="img" aria-label={`${label}, last ${values.length} days: ${values.map((x) => `${x.day} ${format(x.v)}`).join(", ")}`}>
        {values.map((x) => (
          <div className="adm-bar" data-kind={kind} key={x.day} title={`${x.day}: ${format(x.v)}`}>
            <span style={{ height: `${(x.v / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="adm-axis" aria-hidden>
        {values.map((x) => (
          <span key={x.day}>{x.day.slice(8)}</span>
        ))}
      </div>
    </figure>
  );
}

export default async function Overview() {
  const [d, b, series, queue, pending, traffic, people, visitDays] = await Promise.all([
    dashboard(),
    badges(),
    daySeries(14),
    listOrders("active", ""),
    adminPurchases("pending"),
    trafficStats(),
    loginStats(),
    visitSeries(14),
  ]);
  const top = queue.slice(0, 8);
  const manualPending = pending.filter((p) => p.provider === "manual");
  return (
    <>
      <Head title="Overview" sub="Live numbers from the database. All times are UTC." />

      <div className="adm-stats">
        <div className="adm-stat">
          <small>Visitors today</small>
          <b className="num">{fmtNum(traffic.visitors.today, 0)}</b>
          <span className="num">
            {fmtNum(traffic.visitors.d7, 0)} in 7 days, {fmtNum(traffic.visitors.d30, 0)} in 30 days, {fmtNum(traffic.visitors.all, 0)} all time
          </span>
        </div>
        <div className="adm-stat">
          <small>People who signed in</small>
          <b className="num">{fmtNum(people.everSignedIn, 0)}</b>
          <span className="num">
            {fmtNum(people.h24, 0)} in 24 hours, {fmtNum(people.d7, 0)} in 7 days, {fmtNum(people.d30, 0)} in 30 days
          </span>
        </div>
        <Link href="/orders" className="adm-stat">
          <small>Active orders</small>
          <b className="num">{d.active.queued + d.active.working + d.active.revision}</b>
          <span className="num">
            {d.active.queued} queued, {d.active.working} in production, {d.active.revision} revision
          </span>
        </Link>
        <Link href="/orders" className="adm-stat" data-tone={d.overdue > 0 ? "alert" : undefined}>
          <small>Past due time</small>
          <b className="num">{d.overdue}</b>
          <span className="num">{d.dueSoon} more due within 2 hours</span>
        </Link>
        <div className="adm-stat">
          <small>Delivered</small>
          <b className="num">{d.delivered7}</b>
          <span className="num">in 7 days, {d.delivered30} in 30 days</span>
        </div>
        <div className="adm-stat">
          <small>Revenue, 30 days</small>
          <b className="num">{money(d.revenue30)}</b>
          <span className="num">
            {money(d.revenue7)} in 7 days, {money(d.revenueAll)} all time
          </span>
        </div>
        <Link href="/users" className="adm-stat">
          <small>Credits owed to customers</small>
          <b className="num">{fmtNum(d.creditsOutstanding, 0)}</b>
          <span className="num">{fmtNum(d.creditsHeld, 0)} of them held for active orders</span>
        </Link>
        <Link href="/users" className="adm-stat">
          <small>Customers</small>
          <b className="num">{d.users}</b>
          <span className="num">{d.newUsers7} joined in 7 days</span>
        </Link>
        <div className="adm-stat">
          <small>Average time to deliver</small>
          <b className="num">{d.avgDeliveryHours === null ? "No data" : `${d.avgDeliveryHours} h`}</b>
          <span>First deliveries only, revisions excluded</span>
        </div>
        <Link href="/payments" className="adm-stat" data-tone={b.pendingPayments > 0 ? "alert" : undefined}>
          <small>Payments to approve</small>
          <b className="num">{b.pendingPayments}</b>
          <span>
            {b.newRefunds} new refund request{b.newRefunds === 1 ? "" : "s"}, {b.inbox} unread message{b.inbox === 1 ? "" : "s"}
          </span>
        </Link>
      </div>

      <p className="hint" style={{ marginTop: -4 }}>
        Visitors are counted once per person per day, without cookies or stored IP addresses, so someone who comes back on another day counts again. Page views: {fmtNum(traffic.views.today, 0)} today, {fmtNum(traffic.views.d7, 0)} in 7 days, {fmtNum(traffic.views.all, 0)} all time. Accounts: {fmtNum(people.accounts, 0)}.
      </p>

      <div className="adm-cols">
        <Card title="Next to deliver">
          {top.length === 0 ? (
            <Empty>No active orders. New orders appear here with their countdown.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Time left</th>
                  </tr>
                </thead>
                <tbody>
                  {top.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <div className="adm-title-cell">
                          <Link href={`/orders/${o.code}`}>{o.title}</Link>
                          <small>
                            {o.code} · {o.email}
                          </small>
                        </div>
                      </td>
                      <td>
                        <StatusChip status={o.status} urgent={!!o.urgent} />
                      </td>
                      <td>
                        <Countdown dueAt={o.due_at} active />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {queue.length > top.length ? (
            <Link className="link" href="/orders">
              See all {queue.length} active orders
            </Link>
          ) : null}
        </Card>

        <div className="adm-stack">
          <Card title="Payments waiting for approval">
            {manualPending.length === 0 ? (
              <Empty>Nothing waiting.</Empty>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
                {manualPending.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <Link className="link" href="/payments">
                      {p.email}
                    </Link>{" "}
                    <span className="num">
                      {money(p.amount_cents)} · {fmtDate(p.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Visitors per day">
            <Bars values={visitDays.map((s) => ({ day: s.day, v: s.visitors }))} label="Visitors per day" kind="ord" format={(n) => `${n}`} />
          </Card>
          <Card title="Orders per day">
            <Bars values={series.map((s) => ({ day: s.day, v: s.orders }))} label="Orders per day" kind="ord" format={(n) => `${n}`} />
          </Card>
          <Card title="Revenue per day">
            <Bars values={series.map((s) => ({ day: s.day, v: s.revenueCents }))} label="Revenue per day" kind="rev" format={(n) => money(n)} />
          </Card>
        </div>
      </div>
    </>
  );
}
