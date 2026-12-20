import { ActButton, ActForm } from "@/components/admin/Act";
import { Card, Head } from "@/components/admin/Bits";
import { googleConfigured } from "@/lib/auth";
import { adminEmails, SITE } from "@/lib/config";
import { getSetting } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";
import { stripeMode, stripeWebhookSecret } from "@/lib/stripe";
import { CONTENT_DELETE_HOURS, VIDEO_KEEP_DAYS } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

function Row({ label, on, detail }: { label: string; on: boolean; detail: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>
        <span className={`status ${on ? "status-delivered" : "status-queued"}`}>{on ? "Connected" : "Not set"}</span> <span className="hint">{detail}</span>
      </dd>
    </>
  );
}

export default async function SettingsPage() {
  const [hook, payNote, supportNote] = await Promise.all([getSetting("discord_webhook_url"), getSetting("payment_mode_note"), getSetting("support_note")]);
  const smtp = !!(process.env.SMTP_USER && process.env.SMTP_PASS);
  const stripe = paymentProvider() === "stripe";
  const stripeHook = !!stripeWebhookSecret();
  const mode = stripeMode();
  const dbUrl = process.env.DATABASE_URL || "file:./data/framesflow.db";
  const discordEnv = !!(process.env.DISCORD_WEBHOOK_URL || "").trim();
  return (
    <>
      <Head title="Settings" sub="Values saved here are stored in the database. Secrets such as passwords stay in the server environment and are never shown." />
      <div className="adm-cols">
        <div className="adm-stack">
          <Card title="Discord copy of every order">
            <p className="hint">Each new order, revision request and payment is posted to this webhook with the brief attached as a file. The posts are deleted when the customer content is deleted.</p>
            <ActForm action="settings.save" submit="Save settings">
              <div className="field">
                <label className="label" htmlFor="s-hook">
                  Discord webhook address
                </label>
                <input id="s-hook" name="discord_webhook_url" className="input" defaultValue={hook} placeholder="https://discord.com/api/webhooks/..." autoComplete="off" spellCheck={false} />
                <p className="hint">{hook ? "A webhook is saved." : discordEnv ? "None saved here. The DISCORD_WEBHOOK_URL environment value is used." : "No webhook is set, so nothing is posted."}</p>
              </div>
              <div className="field">
                <label className="label" htmlFor="s-pay">
                  Payment instructions shown at checkout
                </label>
                <textarea id="s-pay" name="payment_mode_note" className="textarea" style={{ minHeight: 96 }} defaultValue={payNote} maxLength={1500} />
                <p className="hint">Used when no card payments are connected: where to send the money and what to include. Leave empty to show the default text.</p>
              </div>
              <div className="field">
                <label className="label" htmlFor="s-sup">
                  Support note (optional)
                </label>
                <textarea id="s-sup" name="support_note" className="textarea" style={{ minHeight: 72 }} defaultValue={supportNote} maxLength={1500} />
              </div>
            </ActForm>
            <div>
              <ActButton body={{ action: "discord.test" }}>Send a test message to Discord</ActButton>
            </div>
          </Card>
        </div>

        <div className="adm-stack">
          <Card title="Connections">
            <dl className="kv" style={{ gridTemplateColumns: "10rem minmax(0, 1fr)" }}>
              <Row label="Email (SMTP)" on={smtp} detail={smtp ? `Sending as ${process.env.SMTP_USER}` : "Emails are printed to the server log."} />
              <Row
                label="Card payments"
                on={stripe && stripeHook}
                detail={!stripe ? "Payments are approved by hand." : stripeHook ? `Stripe Checkout, ${mode} mode` : `Stripe ${mode} key is set but STRIPE_WEBHOOK_SECRET is missing, so paid orders are only credited when the customer returns to the site.`}
              />
              <Row label="Google sign-in" on={googleConfigured()} detail={googleConfigured() ? "Enabled on both sites" : "Email code sign-in only."} />
              <Row label="Discord" on={!!hook || discordEnv} detail={hook ? "Saved in settings" : discordEnv ? "From the environment" : "No webhook"} />
              <Row label="Scheduled purge" on={!!process.env.CRON_SECRET} detail={process.env.CRON_SECRET ? "Endpoint protected" : "Set CRON_SECRET"} />
            </dl>
          </Card>
          <Card title="Addresses to register">
            <p className="hint">Paste these into the Stripe and Google dashboards. Both Google addresses are needed so sign-in works on the public site and here.</p>
            <dl className="kv" style={{ gridTemplateColumns: "10rem minmax(0, 1fr)" }}>
              <dt>Stripe webhook</dt>
              <dd style={{ overflowWrap: "anywhere" }}>{SITE.url}/api/stripe/webhook</dd>
              <dt>Stripe events</dt>
              <dd style={{ overflowWrap: "anywhere" }}>checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired</dd>
              <dt>Google redirect 1</dt>
              <dd style={{ overflowWrap: "anywhere" }}>{SITE.url}/api/auth/google/callback</dd>
              <dt>Google redirect 2</dt>
              <dd style={{ overflowWrap: "anywhere" }}>{SITE.adminUrl}/api/auth/google/callback</dd>
            </dl>
          </Card>
          <Card title="Site">
            <dl className="kv" style={{ gridTemplateColumns: "10rem minmax(0, 1fr)" }}>
              <dt>Public site</dt>
              <dd>{SITE.url}</dd>
              <dt>Admin site</dt>
              <dd>{SITE.adminUrl}</dd>
              <dt>Contact email</dt>
              <dd>{SITE.contactEmail}</dd>
              <dt>Admin emails</dt>
              <dd>
                {adminEmails().length ? adminEmails().join(", ") : "None. Nobody can sign in here until ADMIN_EMAILS is set."}
                <span className="hint" style={{ display: "block", marginTop: 4 }}>
                  Only these addresses can open this console. They come from the ADMIN_EMAILS environment variable, separated by commas. Change it in your host settings and deploy again.
                </span>
              </dd>
              <dt>Database</dt>
              <dd>
                {dbUrl.startsWith("file:") ? "Local file" : "Remote database"}
                {dbUrl.startsWith("file:") && process.env.NODE_ENV === "production" ? (
                  <span className="hint" style={{ display: "block", marginTop: 4, color: "var(--danger, #b42318)" }}>
                    This is a file on the server. Serverless hosts such as Cloudflare Workers have no disk for it, so orders, credits and accounts would be lost. Set DATABASE_URL and DATABASE_AUTH_TOKEN to a hosted libSQL (Turso) database.
                  </span>
                ) : null}
              </dd>
            </dl>
          </Card>
          <Card title="Retention">
            <p className="hint">
              Customer links and notes are deleted {CONTENT_DELETE_HOURS} hours after delivery and finished videos {VIDEO_KEEP_DAYS} days after delivery. The purge runs when someone opens the order page and from the scheduled endpoint. You can also run it now.
            </p>
            <div>
              <ActButton body={{ action: "system.purge" }} confirm="Click again to run the purge">
                Run the purge now
              </ActButton>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
