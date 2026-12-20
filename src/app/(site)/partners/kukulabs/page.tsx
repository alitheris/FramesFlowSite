import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { KUKULABS_URL } from "@/lib/links";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "KukuLabs: official FramesFlow partner for AI voiceovers",
  description: "KukuLabs (kukulabs.online) makes AI voiceovers. It is an official FramesFlow partner. Make the voiceover there, then paste the link into your FramesFlow order.",
  path: "/partners/kukulabs",
});

export default function KukuLabsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Partners", path: "/partners/kukulabs" },
          { name: "KukuLabs", path: "/partners/kukulabs" },
        ])}
      />
      <section className="sec-tight">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Partners" }, { name: "KukuLabs" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Official partner
            </p>
            <h1>KukuLabs: AI voiceovers for your videos</h1>
            <p className="lede">
              FramesFlow makes videos from a voiceover. It does not record narration. KukuLabs is our official partner for AI voiceovers, so you can make the voiceover there and bring it here to be turned into a finished video.
            </p>
            <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
              <ButtonLink href={KUKULABS_URL} variant="ink" target="_blank" rel="noopener noreferrer">
                Visit kukulabs.online
              </ButtonLink>
              <ButtonLink href="/login?next=/order" variant="line">
                Start a video
              </ButtonLink>
            </div>
          </header>

          <div className="two-col">
            <div className="prose-ff">
              <h2 style={{ marginTop: 0 }}>How the two fit together</h2>
              <ol>
                <li>
                  Make the voiceover at <a href={KUKULABS_URL} target="_blank" rel="noopener noreferrer">kukulabs.online</a> and save it as an audio file with a share link.
                </li>
                <li>Open the FramesFlow order chat and paste the voiceover link into the order form.</li>
                <li>Pick the balance of clips, stock and animation, and start the 6 hour timer.</li>
                <li>A person reviews the finished video before it is delivered to you.</li>
              </ol>
            </div>
            <div className="prose-ff">
              <h2 style={{ marginTop: 0 }}>Good to know</h2>
              <ul>
                <li>Using KukuLabs is optional. You can send any voiceover, including your own recording.</li>
                <li>The voiceover link must allow anyone with the link to listen, or we cannot open it.</li>
                <li>You are responsible for the rights to the voice you use and for any disclosure YouTube requires for synthetic audio.</li>
                <li>Voiceover files are deleted from our side 2 hours after your video is delivered.</li>
              </ul>
              <p>
                Questions about the partnership: <Link href="/contact">contact us</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>
      <CloseCta />
    </>
  );
}
