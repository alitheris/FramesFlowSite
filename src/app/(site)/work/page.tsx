import { ButtonLink } from "@/components/ui";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { HeroStage, WorkRail } from "@/components/site/HomeParts";
import { CloseCta } from "@/components/site/SiteChrome";
import { WORK } from "@/content/work";
import { absUrl } from "@/lib/config";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Work: sample long-form YouTube videos",
  description: "Watch sample long-form videos made by FramesFlow. Each plays without sound first. Use the sound button to hear it. Clips, stock, 2D and 3D animation.",
  path: "/work",
});

export default function WorkPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Work", path: "/work" },
          ]),
          ...WORK.map((w) => ({
            "@context": "https://schema.org",
            "@type": "VideoObject",
            name: w.title,
            description: `${w.title}, a sample long-form video made with FramesFlow.`,
            thumbnailUrl: `https://i.ytimg.com/vi/${w.youtubeId}/hqdefault.jpg`,
            embedUrl: `https://www.youtube.com/embed/${w.youtubeId}`,
            uploadDate: "2026-12-17",
            publisher: { "@id": absUrl("/#organization") },
          })),
        ]}
      />
      <section className="sec sec-ink" style={{ paddingBlock: "clamp(40px, 6vw, 72px)" }}>
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Work" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Work
            </p>
            <h1>Watch the finished videos first</h1>
            <p className="lede">Each sample starts without sound. Press the sound button to listen, and pick another sample with the tabs.</p>
          </header>
          <div style={{ maxWidth: 960 }}>
            <HeroStage items={WORK} />
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="all-h">
        <div className="wrap">
          <div className="sec-head split">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">All samples</p>
              <h2 id="all-h">Drag the rail or press a sample</h2>
            </div>
            <ButtonLink href="/pricing" variant="ink">
              See pricing
            </ButtonLink>
          </div>
        </div>
        <div className="wrap">
          <WorkRail items={WORK} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
