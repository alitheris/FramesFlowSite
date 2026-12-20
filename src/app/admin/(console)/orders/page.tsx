import Link from "next/link";
import { Empty, Head, mixLabel } from "@/components/admin/Bits";
import { Countdown } from "@/components/admin/Countdown";
import { StatusChip } from "@/components/StatusChip";
import { listOrders, type OrderFilter } from "@/lib/admin";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

const TABS: Array<{ id: OrderFilter; label: string }> = [
  { id: "active", label: "Active" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status: OrderFilter = TABS.some((t) => t.id === sp.status) ? (sp.status as OrderFilter) : "active";
  const q = (sp.q ?? "").slice(0, 80);
  const rows = await listOrders(status, q);
  const href = (s: OrderFilter) => `/orders?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <>
      <Head title="Orders" sub={status === "active" ? "Most urgent first. Orders marked urgent come before the rest." : "Newest first."}>
        <form className="adm-search" action="/orders" method="get" role="search">
          <input type="hidden" name="status" value={status} />
          <label className="sr-only" htmlFor="o-q">
            Search orders
          </label>
          <input id="o-q" className="input" name="q" defaultValue={q} placeholder="Order code, title or email" />
          <button className="btn btn-ink btn-sm" type="submit">
            <span className="btn-label">Search</span>
          </button>
        </form>
      </Head>
      <nav className="adm-tabs" aria-label="Order status">
        {TABS.map((t) => (
          <Link key={t.id} href={href(t.id)} aria-current={status === t.id ? "true" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Empty>{q ? "No orders match that search." : status === "active" ? "No active orders right now." : "No orders here yet."}</Empty>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Time left</th>
                <th>Mix</th>
                <th>Credits</th>
                <th>Placed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const active = o.status === "queued" || o.status === "working" || o.status === "revision";
                return (
                  <tr key={o.id}>
                    <td>
                      <div className="adm-title-cell">
                        <Link href={`/orders/${o.code}`}>{o.title}</Link>
                        <small className="num">{o.code}</small>
                      </div>
                    </td>
                    <td>{o.email}</td>
                    <td>
                      <StatusChip status={o.status} urgent={!!o.urgent} />
                    </td>
                    <td>{active ? <Countdown dueAt={o.due_at} active /> : o.delivered_at ? <span className="num">{fmtDate(o.delivered_at)}</span> : "None"}</td>
                    <td className="num">
                      {o.est_minutes} min · {mixLabel(o)}
                    </td>
                    <td className="num">{o.final_credits ?? `${o.held_credits} held`}</td>
                    <td className="num">{fmtDate(o.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
