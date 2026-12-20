import Link from "next/link";
import { ActForm } from "@/components/admin/Act";
import { Card, Empty, Head } from "@/components/admin/Bits";
import { listRefundRequests } from "@/lib/admin";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Refunds" };

const STATUSES = [
  { id: "new", label: "New" },
  { id: "reviewing", label: "Reviewing" },
  { id: "approved", label: "Approved" },
  { id: "refunded", label: "Refunded" },
  { id: "declined", label: "Declined" },
];

export default async function RefundsPage() {
  const rows = await listRefundRequests();
  return (
    <>
      <Head title="Refund requests" sub="Sent from the refund form. To refund a payment itself, open Payments." />
      {rows.length === 0 ? (
        <Empty>No refund requests yet.</Empty>
      ) : (
        <div className="adm-stack">
          {rows.map((r) => (
            <Card key={r.id}>
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <div>
                  <strong>{r.reason}</strong>
                  <p className="adm-sub num">
                    {fmtDate(r.created_at)} · {r.email}
                    {r.order_code ? ` · order ${r.order_code}` : ""}
                  </p>
                </div>
                <span className={`status status-${r.status === "new" ? "queued" : r.status === "declined" ? "cancelled" : r.status === "reviewing" ? "working" : "delivered"}`}>{STATUSES.find((s) => s.id === r.status)?.label ?? r.status}</span>
              </div>
              <p className="adm-pre">{r.details}</p>
              {r.user_id ? (
                <Link className="link" href={`/users/${r.user_id}`}>
                  Open the customer
                </Link>
              ) : null}
              <ActForm action="refund.update" base={{ id: r.id }} submit="Save">
                <div className="adm-grid-2">
                  <div className="field">
                    <label className="label" htmlFor={`s-${r.id}`}>
                      Status
                    </label>
                    <select id={`s-${r.id}`} name="status" className="select" defaultValue={r.status}>
                      {STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="adm-check" style={{ paddingBottom: 12 }}>
                    <input type="checkbox" name="notify" /> Email the customer this update
                  </label>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`n-${r.id}`}>
                    Note (sent in the email if ticked)
                  </label>
                  <textarea id={`n-${r.id}`} name="note" className="textarea" style={{ minHeight: 72 }} defaultValue={r.admin_note ?? ""} maxLength={1500} />
                </div>
              </ActForm>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
