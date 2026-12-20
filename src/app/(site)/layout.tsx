import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { VisitBeacon } from "@/components/site/VisitBeacon";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="announce">
        <div className="wrap">
          <span>Creator Ultra: choose 100 to 4,000 credits and run 2 videos at once.</span>
          <Link href="/pricing#ultra">See Creator Ultra</Link>
        </div>
      </div>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <VisitBeacon />
    </>
  );
}
