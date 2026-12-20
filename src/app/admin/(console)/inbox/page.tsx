import { ActButton } from "@/components/admin/Act";
import { Card, Empty, Head } from "@/components/admin/Bits";
import { listContactRows } from "@/lib/admin";
import { fmtDate } from "@/lib/util";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inbox" };

export default async function InboxPage() {
  const rows = await listContactRows();
  return (
    <>
      <Head title="Inbox" sub="Messages sent from the contact form. Open ones come first." />
      {rows.length === 0 ? (
        <Empty>No messages yet.</Empty>
      ) : (
        <div className="adm-stack">
          {rows.map((c) => (
            <Card key={c.id}>
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <div>
                  <strong>{c.subject || "No subject"}</strong>
                  <p className="adm-sub num">
                    {fmtDate(c.created_at)} · {c.name || "No name"} · {c.email}
                  </p>
                </div>
                <span className={`status ${c.handled ? "status-delivered" : "status-queued"}`}>{c.handled ? "Handled" : "Open"}</span>
              </div>
              <p className="adm-pre">{c.message}</p>
              <div className="adm-row">
                <Link className="btn btn-ink btn-sm" href={`/email?to=${encodeURIComponent(c.email)}`}>
                  <span className="btn-label">Reply by email</span>
                </Link>
                <ActButton body={{ action: "contact.handled", id: c.id, handled: !c.handled }}>{c.handled ? "Mark open" : "Mark handled"}</ActButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
