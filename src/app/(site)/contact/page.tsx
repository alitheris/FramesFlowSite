import { ContactForm } from "@/components/ContactForms";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { SITE } from "@/lib/config";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact FramesFlow",
  description: `Write to ${SITE.contactEmail} or use the contact form. For refunds use the refund form, and for order status use the timer on your order page.`,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <section className="sec-tight">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Contact", path: "/contact" },
          ]),
          { "@context": "https://schema.org", "@type": "ContactPage", name: "Contact FramesFlow", url: `${SITE.url}/contact` },
        ]}
      />
      <div className="wrap">
        <header className="page-head" style={{ paddingTop: 0 }}>
          <Crumbs items={[{ name: "Home", href: "/" }, { name: "Contact" }]} />
          <h1>Contact us</h1>
          <p className="lede">
            Email <a className="link" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> or send the form. For a refund use the <a className="link" href="/refund">refund form</a> so it reaches the right person with the right details.
          </p>
        </header>
        <div className="two-col">
          <ContactForm email={SITE.contactEmail} />
          <div className="prose-ff">
            <h2 style={{ marginTop: 0 }}>Before you write</h2>
            <ul>
              <li>Order status: open your order page. The countdown shows the time left.</li>
              <li>Changes to a delivered video: use a revision on the order page.</li>
              <li>Credits and plans: the <a href="/credits">credit guide</a> and <a href="/pricing">pricing page</a> have the numbers.</li>
              <li>Billing problems: include the email on your account and the purchase date.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
