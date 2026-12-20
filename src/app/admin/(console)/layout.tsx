import { AdminNav, type NavItem } from "@/components/admin/AdminNav";
import { badges } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const b = await badges();
  const items: NavItem[] = [
    { href: "/", label: "Overview" },
    { href: "/orders", label: "Orders", count: b.activeOrders, alert: b.overdue > 0 },
    { href: "/users", label: "Users" },
    { href: "/payments", label: "Payments", count: b.pendingPayments, alert: true },
    { href: "/refunds", label: "Refunds", count: b.newRefunds, alert: true },
    { href: "/inbox", label: "Inbox", count: b.inbox },
    { href: "/coupons", label: "Coupons" },
    { href: "/email", label: "Email" },
    { href: "/bot", label: "Chat answers" },
    { href: "/settings", label: "Settings" },
  ];
  return (
    <div className="adm">
      <AdminNav items={items} email={admin.email} />
      <main id="main" className="adm-main">
        {children}
      </main>
    </div>
  );
}
