import { JsonLd, PageHead } from "@/components/site/Bits";
import { LinkGrid } from "@/components/site/SeoParts";
import { CloseCta } from "@/components/site/SiteChrome";
import { NICHES } from "@/content/seo";
import { absUrl } from "@/lib/config";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "YouTube video production by niche",
  description: "FramesFlow produces videos for history, finance, true crime, science, technology, health, business, self-improvement, travel, automotive, sports and space channels.",
  path: "/niches",
});

export default function NichesIndex() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Niches", path: "/niches" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "FramesFlow niches",
            itemListElement: NICHES.map((n, i) => ({ "@type": "ListItem", position: i + 1, name: n.name, url: absUrl(`/niches/${n.slug}`) })),
          },
        ]}
      />
      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow="Niches"
            title="Video production for the niche you publish in"
            lede="Each niche page shows which styles fit the subject, example topics and what a typical video costs in credits."
            crumbs={[{ name: "Home", href: "/" }, { name: "Niches" }]}
          />
          <LinkGrid items={NICHES.map((n) => ({ href: `/niches/${n.slug}`, label: n.name, sub: `Typical length ${n.minutes} minutes` }))} />
        </div>
      </section>
      <CloseCta />
    </>
  );
}
