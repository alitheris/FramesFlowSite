import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { SITE } from "@/lib/config";
import { breadcrumbLd, organizationLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "About FramesFlow, a project of Alitheris",
  description: "FramesFlow is a done-for-you video production service for YouTube creators, run as a project of Alitheris. What we make, what we do not, and how to reach us.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={[
          organizationLd(),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
        ]}
      />
      <section className="sec-tight">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "About" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              About
            </p>
            <h1>A video production service built for YouTube creators</h1>
            <p className="lede">
              {SITE.name} is a project of {SITE.parent}. We turn a voiceover into a finished long-form video that a person has checked, with a clock you can watch and a price you can calculate before you order.
            </p>
          </header>

          <div className="two-col">
            <div className="prose-ff">
              <h2 style={{ marginTop: 0 }}>What we make</h2>
              <p>Faceless and narrated YouTube videos in 16:9: documentaries, explainers, listicles, news recaps, video essays and animated stories. The footage comes from YouTube and web clips, licensed stock, 2D animation and 3D animation, in whatever balance you choose.</p>
              <h2>What we do not do</h2>
              <p>
                We do not write scripts or record voiceovers. You send the voiceover. If you need an AI voiceover, our official partner <Link href="/partners/kukulabs">KukuLabs</Link> makes them.
              </p>
              <h2>How we work</h2>
              <p>
                Every price is a published number. Every order has a visible countdown. Source files are deleted 2 hours after delivery and finished videos after 6 days, which is stated in the chat, in emails and on the <Link href="/legal/data-retention">retention page</Link>.
              </p>
              <h2>Contact</h2>
              <p>
                Write to <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> or use the <Link href="/contact">contact form</Link>.
              </p>
            </div>
            <div className="frame raise" style={{ alignSelf: "start" }}>
              <video src="/video/ff-logo-sting.mp4" poster="/video/ff-logo-sting-poster.jpg" muted playsInline loop controls preload="none" aria-label="FramesFlow logo animation" style={{ width: "100%", height: "auto", aspectRatio: "1 / 1", background: "var(--ink)" }} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 40 }}>
            <ButtonLink href="/work">Watch our work</ButtonLink>
            <ButtonLink href="/pricing" variant="line">
              See pricing
            </ButtonLink>
          </div>
        </div>
      </section>
      <CloseCta />
    </>
  );
}
