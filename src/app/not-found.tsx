import Link from "next/link";
import { PageHead } from "@/components/site/Bits";
import { NotFoundSwitch } from "@/components/site/NotFoundSwitch";
import { LinkGrid } from "@/components/site/SeoParts";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

export const metadata = { title: "Page not found" };

// Keep this page free of request APIs such as headers() or cookies(). A dynamic root 404 makes Next.js
// render every route in the app on demand, which turns the whole marketing site into serverless calls.
export default function NotFound() {
  return (
    <NotFoundSwitch
      admin={
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#020202", color: "#fdfdfd", fontFamily: "var(--font-instrument), system-ui, sans-serif" }}>
          <div style={{ textAlign: "center" }}>
            <h1 style={{ fontSize: "1.6rem", margin: 0 }}>Page not found</h1>
            <p style={{ color: "#dedede", margin: "12px 0 20px" }}>This admin page does not exist.</p>
            <Link href="/" style={{ color: "#d8f36a" }}>
              Back to the overview
            </Link>
          </div>
        </main>
      }
    >
      <SiteHeader />
      <main id="main">
        <section className="sec-tight">
          <div className="wrap">
            <PageHead eyebrow="Error 404" title="That page does not exist" lede="The link may be old or mistyped. These pages are a good place to continue." />
            <LinkGrid
              items={[
                { href: "/", label: "Home", sub: "Our work and how it runs" },
                { href: "/pricing", label: "Pricing", sub: "Six plans, from $25" },
                { href: "/work", label: "Our work", sub: "Finished videos" },
                { href: "/how-it-works", label: "How it works", sub: "From voiceover to delivery" },
                { href: "/free-sample", label: "Free sample", sub: "Try one minute first" },
                { href: "/services", label: "Services", sub: "Ten kinds of video" },
              ]}
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </NotFoundSwitch>
  );
}
