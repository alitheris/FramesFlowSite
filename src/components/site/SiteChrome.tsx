import Link from "next/link";
import { NICHES, SERVICES } from "@/content/seo";
import { SITE } from "@/lib/config";
import { HeaderNav } from "./HeaderNav";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="wrap header-row">
        <Logo />
        <HeaderNav services={SERVICES.map((s) => ({ slug: s.slug, name: s.name }))} />
      </div>
    </header>
  );
}

export function CloseCta() {
  return (
    <section className="sec sec-lime close-cta" aria-labelledby="close-h">
      <div className="wrap close-row">
        <div>
          <h2 id="close-h">Send a voiceover. Get a finished video in 6 hours.</h2>
          <p className="lede" style={{ marginTop: 14 }}>
            Plans start at $25 for 15 credits. Your first order takes about two minutes to set up.
          </p>
        </div>
        <div className="close-actions">
          <Link href="/login?next=/order" className="btn btn-ink">
            <span className="btn-label">Start a video</span>
          </Link>
          <Link href="/pricing" className="btn btn-line">
            <span className="btn-label">See pricing</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

const COLS: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: "Product",
    links: [
      ["Our work", "/work"],
      ["How it works", "/how-it-works"],
      ["Pricing", "/pricing"],
      ["How credits work", "/credits"],
      ["Results", "/results"],
      ["Free sample", "/free-sample"],
      ["Reel Runner, free credits", "/free-credits"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["KukuLabs partnership", "/partners/kukulabs"],
      ["Contact", "/contact"],
      ["Request a refund", "/refund"],
      ["Services by niche", "/make"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Terms of service", "/legal/terms"],
      ["Privacy policy", "/legal/privacy"],
      ["Refund policy", "/legal/refund-policy"],
      ["Data retention", "/legal/data-retention"],
      ["Cookie policy", "/legal/cookies"],
      ["Acceptable use", "/legal/acceptable-use"],
      ["Copyright and DMCA", "/legal/dmca"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Logo />
          <p className="footer-blurb">Done-for-you video production for YouTube creators. Send a voiceover, get a finished video in 6 hours. A person reviews every one.</p>
          <a className="footer-mail" href={`mailto:${SITE.contactEmail}`}>
            {SITE.contactEmail}
          </a>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="footer-h">{c.title}</h2>
            <ul>
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap footer-seo">
        <div>
          <h2 className="footer-h">Services</h2>
          <ul className="footer-inline">
            {SERVICES.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`}>{s.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="footer-h">Video production by niche</h2>
          <ul className="footer-inline">
            {NICHES.map((n) => (
              <li key={n.slug}>
                <Link href={`/niches/${n.slug}`}>{n.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <p>
          {SITE.name} is a project of {SITE.parent}. &copy; {SITE.year} {SITE.parent}. All rights reserved.
        </p>
        <p>Your files are deleted 2 hours after delivery. Finished videos are removed after 6 days.</p>
      </div>
    </footer>
  );
}
