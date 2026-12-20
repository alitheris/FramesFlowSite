import Link from "next/link";
import { ActButton, ActForm } from "@/components/admin/Act";
import { Empty, Head, money } from "@/components/admin/Bits";
import { adminPurchases } from "@/lib/admin";
import { paymentProvider } from "@/lib/payments";
import { PLAN_BY_ID } from "@/lib/plans";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payments" };

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "paid", label: "Paid" },
  { id: "refunded", label: "Refunded" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = TABS.some((t) => t.id === sp.status) ? (sp.status as string) : "pending";
  const rows = await adminPurchases(status);
  const mode = paymentProvider();
  return (
    <>
      <Head title="Payments" sub={mode === "stripe" ? "Card payments are confirmed by Stripe automatically. Approve only what you verified by hand." : "No payment provider is connected, so every purchase waits here until you confirm the money arrived."} />
      <nav className="adm-tabs" aria-label="Payment status">
        {TABS.map((t) => (
          <Link key={t.id} href={`/payments?status=${t.id}`} aria-current={status === t.id ? "true" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Empty>No {status === "all" ? "" : status} purchases.</Empty>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="adm-title-cell">
                      <Link href={`/users/${p.user_id}`}>{p.email}</Link>
                      <small className="num">
                        {fmtDate(p.created_at)} · {p.provider}
                      </small>
                      {p.payer_note ? <small>Customer note: {p.payer_note}</small> : null}
                    </div>
                  </td>
                  <td>
                    {PLAN_BY_ID[p.plan_id]?.name ?? p.plan_id}
                    <small style={{ display: "block", color: "var(--muted)" }} className="num">
                      {p.credits} credits
                    </small>
                  </td>
                  <td className="num">
                    {money(p.amount_cents)}
                    {p.coupon ? <small style={{ display: "block", color: "var(--muted)" }}>code {p.coupon}, list {money(p.list_cents)}</small> : null}
                  </td>
                  <td>{p.status}</td>
                  <td>
                    {p.status === "pending" ? (
                      <div className="adm-row">
                        <ActButton body={{ action: "purchase.approve", id: p.id }} variant="ink" confirm="Click again: money received">
                          Approve payment
                        </ActButton>
                        <ActButton body={{ action: "purchase.cancel", id: p.id }} confirm="Click again to cancel">
                          Cancel
                        </ActButton>
                      </div>
                    ) : p.status === "paid" ? (
                      <details>
                        <summary className="link" style={{ cursor: "pointer" }}>
                          Mark refunded
                        </summary>
                        <ActForm action="purchase.refund" base={{ id: p.id }} submit="Mark refunded" variant="danger">
                          <div className="field" style={{ marginTop: 10 }}>
                            <label className="label" htmlFor={`tb-${p.id}`}>
                              Credits to take back (0 to {p.credits})
                            </label>
                            <input id={`tb-${p.id}`} name="takeBack" type="number" min={0} max={p.credits} defaultValue={0} className="input num" />
                          </div>
                          <label className="adm-check">
                            <input type="checkbox" name="endPlan" /> End the plan benefits now
                          </label>
                          <label className="adm-check">
                            <input type="checkbox" name="notify" defaultChecked /> Email the customer
                          </label>
                          <p className="hint">This does not move money. Refund the payment in your payment dashboard too.</p>
                        </ActForm>
                      </details>
                    ) : (
                      "None"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
