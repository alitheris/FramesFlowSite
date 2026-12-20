import Link from "next/link";
import { notFound } from "next/navigation";
import { ActButton, ActForm } from "@/components/admin/Act";
import { Card, Empty, Head, money } from "@/components/admin/Bits";
import { StatusChip } from "@/components/StatusChip";
import { userFull, userLedger, userOrderRows, userPurchases } from "@/lib/admin";
import { isAdminEmail } from "@/lib/config";
import { LEDGER_LABEL } from "@/lib/credits";
import { PLANS, PLAN_BY_ID, fmtNum, type PlanId } from "@/lib/plans";
import { fmtDate, now } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "User" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await userFull(id);
  if (!u) notFound();
  const [ledger, orders, purchases] = await Promise.all([userLedger(u.id), userOrderRows(u.id), userPurchases(u.id)]);
  const live = !!u.plan_id && !!u.plan_until && u.plan_until > now();
  return (
    <>
      <Head
        title={u.email}
        sub={
          <>
            {u.name ?? "No name"} · joined {fmtDate(u.created_at)} · {u.login_count} sign-ins{isAdminEmail(u.email) ? " · admin" : ""}
            {u.blocked ? " · blocked" : ""}
          </>
        }
      >
        <div className="adm-row">
          <Link className="btn btn-line btn-sm" href={`/email?to=${encodeURIComponent(u.email)}`}>
            <span className="btn-label">Write an email</span>
          </Link>
          {!isAdminEmail(u.email) ? (
            <ActButton body={{ action: "user.block", id: u.id, blocked: !u.blocked }} confirm={u.blocked ? undefined : "Click again to block"}>
              {u.blocked ? "Unblock" : "Block user"}
            </ActButton>
          ) : null}
        </div>
      </Head>

      <div className="adm-stats">
        <div className="adm-stat">
          <small>Credit balance</small>
          <b className="num">{fmtNum(u.credits, 0)}</b>
          <span>Held credits are already taken out.</span>
        </div>
        <div className="adm-stat">
          <small>Plan</small>
          <b>{live ? PLAN_BY_ID[u.plan_id as PlanId]?.name ?? u.plan_id : "None"}</b>
          <span className="num">{live && u.plan_until ? `Active until ${fmtDate(u.plan_until)}` : u.plan_id ? "Expired" : "No purchase yet"}</span>
        </div>
        <div className="adm-stat">
          <small>Orders</small>
          <b className="num">{u.orders}</b>
          <span className="num">{u.rev_used} revisions used this period</span>
        </div>
        <div className="adm-stat">
          <small>Free samples used</small>
          <b className="num">{u.sample_used}</b>
          <span>{u.marketing_ok ? "Accepts updates by email" : "Opted out of updates"}</span>
        </div>
      </div>

      <div className="adm-cols even">
        <Card title="Add or remove credits">
          <ActForm action="user.credits" base={{ id: u.id }} submit="Apply" resetOnOk>
            <div className="adm-grid-2">
              <div className="field">
                <label className="label" htmlFor="c-delta">
                  Credits (negative removes)
                </label>
                <input id="c-delta" name="delta" className="input num" type="number" step={1} placeholder="10" />
              </div>
              <div className="field">
                <label className="label" htmlFor="c-note">
                  Reason (shown to the customer)
                </label>
                <input id="c-note" name="note" className="input" maxLength={200} placeholder="Goodwill credit for a late video" />
              </div>
            </div>
          </ActForm>
        </Card>
        <Card title="Set the plan">
          <ActForm action="user.plan" base={{ id: u.id }} submit="Set plan">
            <div className="adm-grid-2">
              <div className="field">
                <label className="label" htmlFor="p-plan">
                  Plan
                </label>
                <select id="p-plan" name="planId" className="select" defaultValue={live ? (u.plan_id as string) : "none"}>
                  <option value="none">No plan</option>
                  {PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-days">
                  Days active
                </label>
                <input id="p-days" name="days" className="input num" type="number" min={1} max={730} defaultValue={30} />
              </div>
            </div>
            <p className="hint">Changes plan benefits only: how many videos run at once and the revision rules. It adds no credits.</p>
          </ActForm>
        </Card>
      </div>

      <Card title="Private note">
        <ActForm action="user.note" base={{ id: u.id }} submit="Save note">
          <div className="field">
            <label className="label sr-only" htmlFor="u-note">
              Note
            </label>
            <textarea id="u-note" name="note" className="textarea" style={{ minHeight: 72 }} defaultValue={u.notes ?? ""} maxLength={2000} />
          </div>
        </ActForm>
      </Card>

      <div className="adm-cols even">
        <Card title="Credit history">
          {ledger.length === 0 ? (
            <Empty>No credit movements yet.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>What</th>
                    <th>Credits</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((l) => (
                    <tr key={l.id}>
                      <td className="num">{fmtDate(l.created_at)}</td>
                      <td>
                        {LEDGER_LABEL[l.kind] ?? l.kind}
                        {l.note ? <small style={{ display: "block", color: "var(--muted)" }}>{l.note}</small> : null}
                      </td>
                      <td className="num" style={{ color: l.delta > 0 ? "var(--ok)" : undefined }}>
                        {l.delta > 0 ? `+${l.delta}` : l.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="adm-stack">
          <Card title="Orders">
            {orders.length === 0 ? (
              <Empty>No orders yet.</Empty>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <div className="adm-title-cell">
                            <Link href={`/orders/${o.code}`}>{o.title}</Link>
                            <small className="num">
                              {o.code} · {fmtDate(o.created_at)}
                            </small>
                          </div>
                        </td>
                        <td>
                          <StatusChip status={o.status} urgent={!!o.urgent} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card title="Purchases">
            {purchases.length === 0 ? (
              <Empty>No purchases yet.</Empty>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <tbody>
                    {purchases.map((p) => (
                      <tr key={p.id}>
                        <td>
                          {PLAN_BY_ID[p.plan_id]?.name ?? p.plan_id}
                          <small style={{ display: "block", color: "var(--muted)" }} className="num">
                            {fmtDate(p.created_at)}
                          </small>
                        </td>
                        <td className="num">
                          {money(p.amount_cents)}
                          <small style={{ display: "block", color: "var(--muted)" }}>{p.credits} credits</small>
                        </td>
                        <td>{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
