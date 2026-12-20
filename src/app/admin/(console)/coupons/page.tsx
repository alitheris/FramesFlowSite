import { ActButton, ActForm } from "@/components/admin/Act";
import { Card, Empty, Head } from "@/components/admin/Bits";
import { couponRows } from "@/lib/admin";
import { couponLabel, couponPlans } from "@/lib/coupons";
import { PLANS, PLAN_BY_ID } from "@/lib/plans";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coupons" };

export default async function CouponsPage() {
  const rows = await couponRows();
  return (
    <>
      <Head title="Coupons" sub="Percent and fixed codes are typed on the pricing page. Free credit codes are redeemed from the customer dashboard." />

      <div className="adm-cols">
        <Card title="Codes">
          {rows.length === 0 ? (
            <Empty>No coupons yet. Create the first one on the right.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Gives</th>
                    <th>Used</th>
                    <th>Window</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const plans = couponPlans(c);
                    const expired = !!c.expires_at && c.expires_at < Date.now();
                    return (
                      <tr key={c.code}>
                        <td>
                          <div className="adm-title-cell">
                            <strong className="num">{c.code}</strong>
                            <small>
                              {c.kind === "sample" ? "Free credits" : plans ? plans.map((p) => PLAN_BY_ID[p].name).join(", ") : "All plans"}
                              {c.note ? ` · ${c.note}` : ""}
                            </small>
                          </div>
                        </td>
                        <td>{couponLabel(c)}</td>
                        <td className="num">
                          {c.used}
                          {c.max_uses ? ` of ${c.max_uses}` : ""}
                          <small style={{ display: "block", color: "var(--muted)" }}>{c.per_user} per customer</small>
                        </td>
                        <td className="num">
                          {c.starts_at ? `From ${fmtDate(c.starts_at)}` : "No start"}
                          <small style={{ display: "block", color: expired ? "var(--danger)" : "var(--muted)" }}>{c.expires_at ? `${expired ? "Ended" : "Until"} ${fmtDate(c.expires_at)}` : "No end"}</small>
                        </td>
                        <td>
                          <div className="adm-row">
                            <ActButton body={{ action: "coupon.toggle", code: c.code, active: !c.active }} variant={c.active ? "line" : "ink"}>
                              {c.active ? "Switch off" : "Switch on"}
                            </ActButton>
                            {c.used === 0 ? (
                              <ActButton body={{ action: "coupon.delete", code: c.code }} confirm="Click again to delete">
                                Delete
                              </ActButton>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Create or update a code">
          <p className="hint">Saving a code that already exists updates it and keeps its usage count.</p>
          <ActForm action="coupon.save" submit="Save coupon" resetOnOk>
            <div className="adm-grid-2">
              <div className="field">
                <label className="label" htmlFor="k-code">
                  Code
                </label>
                <input id="k-code" name="code" className="input num" maxLength={32} placeholder="LAUNCH20" autoCapitalize="characters" />
              </div>
              <div className="field">
                <label className="label" htmlFor="k-kind">
                  Type
                </label>
                <select id="k-kind" name="kind" className="select" defaultValue="percent">
                  <option value="percent">Percent off a plan</option>
                  <option value="fixed">Dollars off a plan</option>
                  <option value="sample">Free credits</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="k-value">
                Value
              </label>
              <input id="k-value" name="value" className="input num" type="number" min={0} step="any" placeholder="20" />
              <p className="hint">Percent: 1 to 100. Dollars: the amount off, for example 10. Free credits: the number of credits.</p>
            </div>
            <div className="adm-grid-2">
              <div className="field">
                <label className="label" htmlFor="k-max">
                  Total uses (empty = no limit)
                </label>
                <input id="k-max" name="maxUses" className="input num" type="number" min={1} />
              </div>
              <div className="field">
                <label className="label" htmlFor="k-per">
                  Uses per customer
                </label>
                <input id="k-per" name="perUser" className="input num" type="number" min={1} defaultValue={1} />
              </div>
            </div>
            <div className="adm-grid-2">
              <div className="field">
                <label className="label" htmlFor="k-from">
                  Starts (optional)
                </label>
                <input id="k-from" name="startsAt" className="input" type="date" />
              </div>
              <div className="field">
                <label className="label" htmlFor="k-to">
                  Ends (optional)
                </label>
                <input id="k-to" name="expiresAt" className="input" type="date" />
              </div>
            </div>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="label" style={{ marginBottom: 6 }}>
                Plans it works on (none ticked = all)
              </legend>
              <div className="adm-checks">
                {PLANS.map((p) => (
                  <label className="adm-check" key={p.id}>
                    <input type="checkbox" name="plans[]" value={p.id} /> {p.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="field">
              <label className="label" htmlFor="k-note">
                Note for yourself (optional)
              </label>
              <input id="k-note" name="note" className="input" maxLength={200} />
            </div>
          </ActForm>
        </Card>
      </div>
    </>
  );
}
