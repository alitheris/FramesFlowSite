import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { TimerCard } from "@/components/order/ChatPanel";
import { RevisionForm } from "@/components/RevisionForm";
import { StatusChip } from "@/components/StatusChip";
import { requireUser } from "@/lib/auth";
import { RETENTION_NOTICE } from "@/lib/config";
import { hasPaidPlan } from "@/lib/credits";
import { getOrderFor, orderMix, resolveVideoLink, revisionState, runPurge } from "@/lib/orders";
import { CONTENT_DELETE_HOURS, STYLE_LABEL, VIDEO_KEEP_DAYS, deliveryHours, fmtNum, type StyleKey } from "@/lib/plans";
import { pageMeta } from "@/lib/seo";
import { DAY, HOUR, fmtDate } from "@/lib/util";

export const metadata = pageMeta({ title: "Your order", description: "Order status, timer and delivery.", path: "/orders", noindex: true });
export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/orders/${id}`);
  await runPurge().catch(() => {});
  const o = await getOrderFor(user.id, id);
  if (!o) notFound();
  const mix = orderMix(o);
  const link = o.video_url && !o.video_purged_at ? resolveVideoLink(o.video_url) : null;
  const rev = o.status === "delivered" ? await revisionState(user, o) : null;
  const contentGone = !!o.content_purged_at;
  const clientOrder = { id: o.id, code: o.code, title: o.title, status: o.status, createdAt: o.created_at, dueAt: o.due_at, deliveredAt: o.delivered_at };
  const freeSample = !(await hasPaidPlan(user.id));

  return (
    <div className="app-wrap">
      <div>
        <Link href="/dashboard" className="link-arrow" style={{ marginBottom: 10 }}>
          Dashboard
        </Link>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
          <h1 style={{ fontSize: "clamp(1.5rem, 1.2rem + 1vw, 2.1rem)" }}>{o.title}</h1>
          <StatusChip status={o.status} urgent={!!o.urgent} />
        </div>
        <p className="hint num">
          {o.code} | Submitted {fmtDate(o.created_at)}
        </p>
      </div>

      {freeSample ? (
        <p className="callout" role="note">
          This is a free sample, so the video carries the Made with FramesFlow badge. Buying any plan removes it from your videos.{" "}
          <Link href="/free-sample" className="link">
            How the free sample works
          </Link>
          .
        </p>
      ) : null}

      {o.status === "queued" || o.status === "working" || o.status === "revision" ? (
        <section className="panel" aria-label="Timer">
          <TimerCard order={clientOrder} />
          <p className="hint num">
            Target delivery {fmtDate(o.due_at)}
            {o.extra_minutes ? `, including ${o.extra_minutes} extra minutes added by us` : ""}. You will get an email when the video is ready. Delivery window for this mix: {deliveryHours(mix)} hours.
          </p>
        </section>
      ) : null}

      {o.status === "delivered" ? (
        <section aria-label="Your video" style={{ display: "grid", gap: 14 }}>
          {link ? (
            <div className="video-box">
              {link.embed ? (
                <div className="vb-frame">
                  {link.kind === "file" ? <video src={link.embed} controls preload="metadata" playsInline /> : <iframe src={link.embed} title={`Video for ${o.title}`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
                </div>
              ) : null}
              <div className="vb-bar">
                <span className="num" style={{ fontSize: "0.9rem" }}>
                  Delivered {o.delivered_at ? fmtDate(o.delivered_at) : ""}
                </span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <ButtonLink href={link.download} variant="lime" target="_blank" rel="noopener noreferrer" small>
                    {link.embed ? "Open link" : "Open video link"}
                  </ButtonLink>
                  <a href={`/api/orders/${o.code}/download`} className="btn btn-paper btn-sm">
                    <span className="btn-label">Download video</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="callout">
              <h3>This video was deleted</h3>
              <p style={{ color: "var(--muted)" }}>Finished videos are kept for {VIDEO_KEEP_DAYS} days after delivery and then permanently deleted. You can start a new order at any time.</p>
            </div>
          )}
          {o.delivery_note ? <p className="callout">{o.delivery_note}</p> : null}
          {o.delivered_at && !o.video_purged_at ? (
            <p className="hint num">
              Source files {o.content_purged_at ? "were" : "are"} deleted {CONTENT_DELETE_HOURS} hours after delivery ({fmtDate(o.delivered_at + CONTENT_DELETE_HOURS * HOUR)}). This video is permanently deleted on {fmtDate(o.delivered_at + VIDEO_KEEP_DAYS * DAY)}. Download it before then.
            </p>
          ) : null}
        </section>
      ) : null}

      <div className="two-col" style={{ alignItems: "start" }}>
        <section className="panel" aria-labelledby="brief-h">
          <h2 id="brief-h">Order details</h2>
          <dl className="kv">
            <dt>Length</dt>
            <dd className="num">{fmtNum(o.est_minutes, 1)} minutes</dd>
            <dt>Mix</dt>
            <dd>
              {(Object.keys(STYLE_LABEL) as StyleKey[])
                .filter((k) => mix[k] > 0)
                .map((k) => `${STYLE_LABEL[k]} ${mix[k]}%`)
                .join(", ")}
            </dd>
            <dt>Credits</dt>
            <dd className="num">
              {o.final_credits !== null ? `${o.final_credits} charged` : `${o.held_credits} held (final amount is settled at delivery)`}
            </dd>
            <dt>Voiceover</dt>
            <dd>{contentGone || !o.voice_url ? "Deleted" : <a className="link" href={o.voice_url} target="_blank" rel="noopener noreferrer">{o.voice_url}</a>}</dd>
            <dt>Script</dt>
            <dd>{contentGone ? "Deleted" : o.script_url ? <a className="link" href={o.script_url} target="_blank" rel="noopener noreferrer">{o.script_url}</a> : "None"}</dd>
            <dt>Reference</dt>
            <dd>{contentGone ? "Deleted" : o.ref_url ? <a className="link" href={o.ref_url} target="_blank" rel="noopener noreferrer">{o.ref_url}</a> : "None"}</dd>
            <dt>Notes</dt>
            <dd style={{ whiteSpace: "pre-wrap" }}>{contentGone ? "Deleted" : o.notes || "None"}</dd>
          </dl>
          <p className="hint">{RETENTION_NOTICE}</p>
        </section>

        {rev ? (
          <section className="panel" aria-labelledby="rev-h">
            <h2 id="rev-h">Request a revision</h2>
            <RevisionForm orderId={o.code} summary={rev.summary} allowed={rev.allowed && !o.video_purged_at} reason={rev.reason ?? (o.video_purged_at ? "This video was deleted. Start a new order." : undefined)} />
          </section>
        ) : (
          <section className="panel" aria-labelledby="help-h">
            <h2 id="help-h">While you wait</h2>
            <p style={{ color: "var(--muted)" }}>Ask the order chat how much time is left, or check your credits. You will get an email as soon as the video is ready.</p>
            <div>
              <ButtonLink href="/order" variant="line">
                Open the chat
              </ButtonLink>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
