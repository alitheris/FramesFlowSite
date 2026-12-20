import Link from "next/link";
import { notFound } from "next/navigation";
import { ActButton, ActForm } from "@/components/admin/Act";
import { Card, Head, mixLabel } from "@/components/admin/Bits";
import { Countdown } from "@/components/admin/Countdown";
import { DeliverForm } from "@/components/admin/DeliverForm";
import { StatusChip } from "@/components/StatusChip";
import { orderFull } from "@/lib/admin";
import { hasPaidPlan } from "@/lib/credits";
import { orderMix } from "@/lib/orders";
import { PLAN_BY_ID, STYLE_LABEL, quoteCredits, type PlanId, type StyleKey } from "@/lib/plans";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order" };

const Link2 = ({ href }: { href: string | null }) =>
  href ? (
    <a className="link" href={href} target="_blank" rel="noopener noreferrer">
      {href}
    </a>
  ) : (
    <>None</>
  );

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const full = await orderFull(id);
  if (!full) notFound();
  const { order: o, revisions, user } = full;
  const active = o.status === "queued" || o.status === "working" || o.status === "revision";
  const mix = orderMix(o);
  const q = quoteCredits(o.est_minutes, mix);
  const gone = !!o.content_purged_at;
  const plan = o.plan_id ? PLAN_BY_ID[o.plan_id as PlanId]?.name ?? o.plan_id : "No active plan";
  const freeSample = !(await hasPaidPlan(user.id));

  return (
    <>
      <Head
        title={o.title}
        sub={
          <>
            <span className="num">{o.code}</span> · placed {fmtDate(o.created_at)} ·{" "}
            <Link className="link" href={`/users/${user.id}`}>
              {user.email}
            </Link>
          </>
        }
      >
        <div className="adm-row">
          <StatusChip status={o.status} urgent={!!o.urgent} />
          <span style={{ fontSize: "1.25rem", fontFamily: "var(--font-display)", fontWeight: 650 }}>
            <Countdown dueAt={o.due_at} active={active} />
          </span>
        </div>
      </Head>

      {freeSample ? (
        <p className="callout" role="note" style={{ marginBottom: 16 }}>
          <strong>Free sample.</strong> This customer has not bought a plan. Put the Made with FramesFlow badge on the finished video before you deliver it.
        </p>
      ) : null}

      <div className="adm-cols">
        <div className="adm-stack">
          <Card title="Brief">
            <dl className="kv">
              <dt>Length</dt>
              <dd>{o.est_minutes} minutes</dd>
              <dt>Mix</dt>
              <dd>
                {(Object.keys(STYLE_LABEL) as StyleKey[])
                  .filter((k) => mix[k] > 0)
                  .map((k) => `${STYLE_LABEL[k]} ${mix[k]}%`)
                  .join(", ")}{" "}
                <span className="num">({mixLabel(o)})</span>
              </dd>
              <dt>Credits</dt>
              <dd className="num">
                {o.final_credits !== null ? `${o.final_credits} charged (${o.final_minutes} min)` : `${o.held_credits} held, ${q.raw} exact estimate`}
              </dd>
              <dt>Voiceover</dt>
              <dd>{gone ? "Deleted after delivery" : <Link2 href={o.voice_url} />}</dd>
              <dt>Script</dt>
              <dd>{gone ? "Deleted after delivery" : <Link2 href={o.script_url} />}</dd>
              <dt>Reference</dt>
              <dd>{gone ? "Deleted after delivery" : <Link2 href={o.ref_url} />}</dd>
              <dt>Notes</dt>
              <dd>{gone ? "Deleted after delivery" : o.notes ? <span style={{ whiteSpace: "pre-wrap" }}>{o.notes}</span> : "None"}</dd>
              <dt>Plan at order</dt>
              <dd>{plan}</dd>
              <dt>Due</dt>
              <dd className="num">
                {fmtDate(o.due_at)}
                {o.extra_minutes ? ` (${o.extra_minutes > 0 ? "+" : ""}${o.extra_minutes} min added)` : ""}
              </dd>
              {o.delivered_at ? (
                <>
                  <dt>Delivered</dt>
                  <dd className="num">{fmtDate(o.delivered_at)}</dd>
                </>
              ) : null}
              {o.video_url ? (
                <>
                  <dt>Video</dt>
                  <dd>
                    <Link2 href={o.video_url} />
                  </dd>
                </>
              ) : null}
              {o.video_purged_at ? (
                <>
                  <dt>Video</dt>
                  <dd>Deleted {fmtDate(o.video_purged_at)}</dd>
                </>
              ) : null}
            </dl>
            <div className="adm-row">
              <a className="btn btn-line btn-sm" href={`/api/admin/orders/${o.code}/brief?format=docx`}>
                <span className="btn-label">Download brief (.docx)</span>
              </a>
              <a className="btn btn-line btn-sm" href={`/api/admin/orders/${o.code}/brief?format=md`}>
                <span className="btn-label">Download brief (.md)</span>
              </a>
            </div>
          </Card>

          {revisions.length ? (
            <Card title={`Revision requests (${revisions.length})`}>
              {revisions.map((r) => (
                <div key={r.id} className="adm-pre">
                  <small className="num" style={{ display: "block", color: "var(--muted)", marginBottom: 6 }}>
                    {fmtDate(r.created_at)} · {r.status}
                  </small>
                  {r.note}
                  {r.links ? `\n\nLinks: ${r.links}` : ""}
                </div>
              ))}
            </Card>
          ) : null}

          <Card title="Message the customer">
            <p className="hint">Appears in their order chat as a message from support. It does not send an email.</p>
            <ActForm action="order.message" base={{ id: o.id }} submit="Send message" resetOnOk>
              <div className="field">
                <label className="label sr-only" htmlFor="m-text">
                  Message
                </label>
                <textarea id="m-text" name="text" className="textarea" style={{ minHeight: 84 }} maxLength={1500} />
              </div>
            </ActForm>
          </Card>

          <Card title="Private note">
            <ActForm action="order.note" base={{ id: o.id }} submit="Save note">
              <div className="field">
                <label className="label sr-only" htmlFor="n-text">
                  Note
                </label>
                <textarea id="n-text" name="note" className="textarea" style={{ minHeight: 72 }} defaultValue={o.admin_note ?? ""} maxLength={2000} />
                <p className="hint">Only admins see this.</p>
              </div>
            </ActForm>
          </Card>
        </div>

        <div className="adm-stack">
          {active ? (
            <Card title="Production">
              <div className="adm-row">
                <ActButton body={{ action: "order.status", id: o.id, status: "working" }} variant={o.status === "working" ? "ink" : "line"}>
                  Mark in production
                </ActButton>
                <ActButton body={{ action: "order.status", id: o.id, status: "queued" }} variant={o.status === "queued" ? "ink" : "line"}>
                  Back to queue
                </ActButton>
                <ActButton body={{ action: "order.urgent", id: o.id, urgent: !o.urgent }}>{o.urgent ? "Remove urgent flag" : "Mark urgent"}</ActButton>
              </div>
              <div>
                <p className="label" style={{ marginBottom: 6 }}>
                  Add time to the countdown
                </p>
                <div className="adm-row">
                  {[30, 60, 120, 360].map((m) => (
                    <ActButton key={m} body={{ action: "order.addTime", id: o.id, minutes: m }}>
                      +{m >= 60 ? `${m / 60} h` : `${m} min`}
                    </ActButton>
                  ))}
                  <ActButton body={{ action: "order.addTime", id: o.id, minutes: -30 }}>-30 min</ActButton>
                </div>
                <ActForm action="order.addTime" base={{ id: o.id }} submit="Apply" resetOnOk className="adm-form adm-inline">
                  <div className="field" style={{ marginTop: 10 }}>
                    <label className="label" htmlFor="t-min">
                      Custom minutes (negative removes time)
                    </label>
                    <input id="t-min" className="input num" name="minutes" type="number" step={5} min={-1440} max={10080} placeholder="45" />
                  </div>
                </ActForm>
              </div>
            </Card>
          ) : null}

          <Card title={o.status === "delivered" ? "Delivery" : "Deliver the video"}>
            {o.status === "cancelled" ? (
              <p className="hint">This order was cancelled.</p>
            ) : (
              <DeliverForm
                orderId={o.id}
                estMinutes={o.est_minutes}
                mix={mix}
                chargedBefore={o.final_credits}
                heldCredits={o.held_credits}
                videoUrl={o.video_url}
                delivered={!!o.delivered_at}
              />
            )}
            {o.status === "delivered" ? (
              <div className="adm-row" style={{ marginTop: 4 }}>
                <ActButton body={{ action: "order.email", id: o.id }}>{o.mail_sent_at ? "Send the delivery email again" : "Send the delivery email"}</ActButton>
                <span className="hint num">{o.mail_sent_at ? `Last sent ${fmtDate(o.mail_sent_at)}` : "Not sent yet"}</span>
              </div>
            ) : null}
          </Card>

          {o.status === "queued" || o.status === "working" ? (
            <Card title="Cancel order">
              <p className="hint">Cancelling returns the {o.held_credits} held credits to the customer and tells them in the chat.</p>
              <div>
                <ActButton body={{ action: "order.cancel", id: o.id }} variant="line" confirm="Click again to cancel">
                  Cancel this order
                </ActButton>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
