import { JsonLd, PageHead } from "@/components/site/Bits";
import { LinkGrid } from "@/components/site/SeoParts";
import { CloseCta } from "@/components/site/SiteChrome";
import { SERVICES } from "@/content/seo";
import { deliveryHours } from "@/lib/plans";
import { absUrl } from "@/lib/config";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Video production services for YouTube creators",
  description: "Ten kinds of YouTube video FramesFlow produces from your voiceover: faceless, documentary, video essay, explainer, listicle, 2D, 3D, stock, news recap and voiceover to video.",
  path: "/services",
});

export default function ServicesIndex() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Services", path: "/services" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "FramesFlow services",
            itemListElement: SERVICES.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: absUrl(`/services/${s.slug}`) })),
          },
        ]}
      />
      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow="Services"
            title="Every kind of video we make from a voiceover"
            lede="You bring the voiceover. We build the picture. Pick the format closest to your channel to see what it costs in credits and how long it takes."
            crumbs={[{ name: "Home", href: "/" }, { name: "Services" }]}
          />
          <LinkGrid items={SERVICES.map((s) => ({ href: `/services/${s.slug}`, label: s.name, sub: `Usual delivery: ${deliveryHours(s.mix)} hours` }))} />
        </div>
      </section>
      <CloseCta />
    </>
  );
}
