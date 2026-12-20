const LABEL: Record<string, string> = {
  queued: "In queue",
  working: "In production",
  revision: "Revision",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function StatusChip({ status, urgent }: { status: string; urgent?: boolean }) {
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <span className={`status status-${status}`}>{LABEL[status] ?? status}</span>
      {urgent ? <span className="status status-urgent">Urgent</span> : null}
    </span>
  );
}
