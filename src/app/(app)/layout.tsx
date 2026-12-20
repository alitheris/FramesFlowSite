import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteChrome";
import { SITE } from "@/lib/config";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="app-main">
        {children}
      </main>
      <footer className="app-foot">
        <div className="wrap">
          <span>{SITE.name}, a project of {SITE.parent}</span>
          <nav aria-label="Account footer" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Link href="/credits">Credits</Link>
            <Link href="/refund">Refunds</Link>
            <Link href="/legal/data-retention">Data retention</Link>
            <Link href="/legal/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
