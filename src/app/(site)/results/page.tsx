import Image from "next/image";
import { ButtonLink } from "@/components/ui";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { RESULTS } from "@/content/results";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

const hasResults = RESULTS.length > 0;

export const metadata = pageMeta({
  title: "Results: YouTube Analytics from channels we worked with",
  description: "Real YouTube Analytics screenshots from channels that use FramesFlow videos, with the period and metric each one shows.",
  path: "/results",
  noindex: !hasResults,
});

export default function ResultsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Results", path: "/results" },
        ])}
      />
      <section className="sec-tight">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Results" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Results
            </p>
            <h1>What channels saw in YouTube Analytics</h1>
            <p className="lede">Screenshots come straight from YouTube Studio, with the period and metric each one shows. Results depend on the channel, the topic and the voiceover, so treat them as examples, not promises.</p>
          </header>

          {hasResults ? (
            <div className="result-grid">
              {RESULTS.map((r) => (
                <figure className="result-card" key={r.id}>
                  <Image src={r.image} width={r.width} height={r.height} alt={r.alt} sizes="(max-width: 700px) 100vw, 400px" />
                  <figcaption className="body">
                    <strong>{r.headline}</strong>
                    <span className="hint">
                      {r.channelType}, {r.period}
                    </span>
                    <span style={{ color: "var(--muted)", fontSize: "0.92rem" }}>{r.detail}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2 style={{ fontSize: "1.4rem" }}>Screenshots are being added</h2>
              <p style={{ color: "var(--muted)" }}>We only publish real YouTube Analytics screenshots, shown with permission and with the period and metric they cover. They will appear here as they are cleared. Until then, watch the finished videos.</p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <ButtonLink href="/work">Watch our work</ButtonLink>
                <ButtonLink href="/pricing" variant="line">
                  See pricing
                </ButtonLink>
              </div>
            </div>
          )}
        </div>
      </section>
      <CloseCta />
    </>
  );
}
