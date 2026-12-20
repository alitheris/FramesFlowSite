import Link from "next/link";
import { RefundForm } from "@/components/ContactForms";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { getUser } from "@/lib/auth";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Request a refund",
  description: "Ask FramesFlow for a refund of unused credits within 7 days of purchase, or for a missed delivery window. A person reviews every request and replies by email.",
  path: "/refund",
});

export default async function RefundPage() {
  const user = await getUser();
  return (
    <section className="sec-tight">
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Refund", path: "/refund" },
        ])}
      />
      <div className="wrap">
        <header className="page-head" style={{ paddingTop: 0 }}>
          <Crumbs items={[{ name: "Home", href: "/" }, { name: "Refund" }]} />
          <h1>Request a refund</h1>
          <p className="lede">
            Unused credits can be refunded within 7 days of purchase, and orders delivered after the window without an agreed extension are covered. Read the <Link href="/legal/refund-policy" className="link">refund policy</Link> first, then tell us what happened.
          </p>
        </header>
        <div className="two-col">
          <RefundForm defaultEmail={user?.email ?? ""} />
          <div className="prose-ff">
            <h2 style={{ marginTop: 0 }}>What happens next</h2>
            <ol>
              <li>Your request and email arrive in our admin console.</li>
              <li>A person checks your account, purchase and order.</li>
              <li>You get an email with the decision. We aim to answer within 3 business days.</li>
              <li>Approved refunds go back to the original payment method.</li>
            </ol>
            <p>Credits from free coupons or the game have no cash value and cannot be refunded.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
