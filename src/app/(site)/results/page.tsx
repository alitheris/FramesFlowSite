import { ButtonLink } from "@/components/ui";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { ResultsGallery } from "@/components/ResultsGallery";
import { CloseCta } from "@/components/site/SiteChrome";
import { RESULTS } from "@/content/results";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

const hasResults = RESULTS.length > 0;

export const metadata = pageMeta({
  title: "Results: real YouTube Analytics screenshots",
  description: "YouTube Studio screenshots with the impressions, click-through rate and audience retention each one shows, and the period it covers.",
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
            <h1>Real numbers from YouTube Analytics</h1>
            <p className="lede">Screenshots come straight from YouTube Studio. Under each one we list the figures you can read in it and the period it covers. Results depend on the channel, the topic and the voiceover, so treat them as examples, not promises.</p>
          </header>

          {hasResults ? (
            <ResultsGallery items={RESULTS} variant="page" />
          ) : (
            <div className="empty-state">
              <h2 style={{ fontSize: "1.4rem" }}>Screenshots are being added</h2>
              <p style={{ color: "var(--muted)" }}>We only publish real YouTube Analytics screenshots, shown with the period and metric they cover. They will appear here as they are cleared. Until then, watch the finished videos.</p>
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
