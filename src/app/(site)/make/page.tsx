import Link from "next/link";
import { JsonLd, PageHead } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { NICHES, SERVICES, comboSlug } from "@/content/seo";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Video formats by niche",
  description: "Every FramesFlow video format for every niche: 10 formats across 12 niches, each with its credit cost, delivery time and example titles.",
  path: "/make",
});

export default function MakeIndex() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Formats by niche", path: "/make" },
        ])}
      />
      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow="All formats"
            title="Video formats by niche"
            lede="Pick a format, then your niche, to see its credit cost, delivery time and example titles."
            crumbs={[{ name: "Home", href: "/" }, { name: "Formats by niche" }]}
          />
          <div style={{ display: "grid", gap: 40 }}>
            {SERVICES.map((s) => (
              <section key={s.slug} aria-labelledby={`h-${s.slug}`}>
                <h2 id={`h-${s.slug}`} style={{ fontSize: "1.3rem" }}>
                  <Link href={`/services/${s.slug}`}>{s.name}</Link>
                </h2>
                <ul className="tag-row" style={{ marginTop: 14 }}>
                  {NICHES.map((n) => (
                    <li key={n.slug}>
                      <Link className="chip" href={`/make/${comboSlug(s.slug, n.slug)}`}>
                        {n.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>
      <CloseCta />
    </>
  );
}
