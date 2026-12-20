import { Card, Empty, Head } from "@/components/admin/Bits";
import { EmailComposer } from "@/components/admin/EmailComposer";
import { mailLog } from "@/lib/admin";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Email" };

export default async function EmailPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const sp = await searchParams;
  const log = await mailLog(60);
  const smtp = !!(process.env.SMTP_USER && process.env.SMTP_PASS);
  return (
    <>
      <Head title="Email" sub={smtp ? "Sent through your SMTP account." : "No SMTP account is set, so emails are printed to the server log instead of being sent."} />
      <div className="adm-cols">
        <Card title="Write an email">
          <EmailComposer defaultTo={(sp.to ?? "").slice(0, 200)} />
        </Card>
        <Card title="Recent emails">
          {log.length === 0 ? (
            <Empty>Nothing sent yet.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>To and subject</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {log.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="adm-title-cell">
                          <strong style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{m.subject}</strong>
                          <small className="num">
                            {m.to_addr} · {fmtDate(m.created_at)}
                          </small>
                        </div>
                      </td>
                      <td>
                        <span className={`status ${m.status === "failed" ? "status-urgent" : m.status === "sent" ? "status-delivered" : "status-queued"}`}>{m.status === "console" ? "Logged only" : m.status}</span>
                        {m.error ? <small style={{ display: "block", color: "var(--danger)", maxWidth: 220 }}>{m.error}</small> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
