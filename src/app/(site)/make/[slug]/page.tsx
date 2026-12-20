import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { Faq, JsonLd, PageHead, UpdatedLine } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { CreditMath, LinkGrid, PlanFit, lc } from "@/components/site/SeoParts";
import { NICHES, SERVICES, activeStyles, allComboSlugs, comboFacts, comboSlug, mixSentence, parseComboSlug } from "@/content/seo";
import { STYLE_LABEL, fmtNum } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta, serviceLd } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return allComboSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = parseComboSlug(slug);
  if (!c) return {};
  const f = comboFacts(c.service, c.niche);
  return pageMeta({
    title: `${c.service.name} for ${c.niche.channels}`,
    description: `A ${c.niche.minutes} minute ${lc(c.niche.name)} video made from your voiceover uses ${f.quote.charged} credits and arrives in about ${f.hours} hours. Every video is checked by a person.`,
    path: `/make/${slug}`,
  });
}

export default async function ComboPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = parseComboSlug(slug);
  if (!c) notFound();
  const { service, niche } = c;
  const path = `/make/${slug}`;
  const f = comboFacts(service, niche);
  const styles = activeStyles(service.mix);

  const faqs = [
    ...niche.faqs,
    ...service.faqs,
    {
      q: `How many credits does a ${niche.minutes} minute ${service.noun} for ${niche.channels} use?`,
      a: `With the usual mix of ${mixSentence(service.mix)}, it uses ${fmtNum(f.quote.raw)} credits exactly and is charged ${f.quote.charged}, because the total is rounded down. Your own mix can be higher or lower.`,
    },
    { q: "How fast is delivery?", a: `About ${f.hours} hours for this mix, counted from the moment you submit the order.` },
  ];

  const sameNiche = service.related
    .map((r) => SERVICES.find((s) => s.slug === r))
    .filter((s): s is (typeof SERVICES)[number] => !!s)
    .map((s) => ({ href: `/make/${comboSlug(s.slug, niche.slug)}`, label: `${s.name} for ${niche.channels}` }));
  const idx = NICHES.findIndex((n) => n.slug === niche.slug);
  const sameService = [1, 2, 3].map((o) => NICHES[(idx + o) % NICHES.length]).map((n) => ({ href: `/make/${comboSlug(service.slug, n.slug)}`, label: `${service.name} for ${n.channels}` }));

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Formats by niche", path: "/make" },
            { name: `${service.name} for ${niche.channels}`, path },
          ]),
          serviceLd({ name: `${service.name} for ${niche.channels}`, description: service.what, path }),
          faqLd(faqs),
        ]}
      />

      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow={`${niche.name} channels`}
            title={`${service.name} for ${niche.channels}`}
            lede={`Send a voiceover for a ${niche.minutes} minute ${lc(niche.name)} video. FramesFlow returns a finished ${service.noun} in about ${f.hours} hours. A person checks it before you see it.`}
            crumbs={[{ name: "Home", href: "/" }, { name: "Formats by niche", href: "/make" }, { name: `${service.name} for ${niche.channels}` }]}
          >
            <UpdatedLine />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <ButtonLink href="/login?next=/order" magnetic>
                Start a video
              </ButtonLink>
              <ButtonLink href={`/services/${service.slug}`} variant="line">
                About {lc(service.name)}
              </ButtonLink>
            </div>
          </PageHead>
          <div className="def" style={{ marginTop: 8 }}>
            <p>{service.definition}</p>
          </div>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="look-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">What you get</p>
            <h2 id="look-h">How a {service.noun} for {niche.channels} is built</h2>
            <p className="lede">The usual mix for this format is {mixSentence(service.mix)}. This is how each style serves a {lc(niche.name)} channel.</p>
          </div>
          <div className="three-col" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {styles.map((k) => (
              <div className="def" key={k}>
                <h3>{STYLE_LABEL[k]}</h3>
                <p style={{ marginTop: 8 }}>{niche.styles[k]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="ideas-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Ideas</p>
            <h2 id="ideas-h" style={{ marginTop: 14 }}>
              Title ideas for this format
            </h2>
            <p className="lede" style={{ marginTop: 14 }}>
              Examples of how a {service.noun} title can be framed for {niche.channels}. Your voiceover and topic come first; these only show the shape.
            </p>
            <p className="callout" style={{ marginTop: 24 }}>
              {niche.caution}
            </p>
          </div>
          <ul className="topic-list">
            {niche.topics.map((t) => (
              <li key={t}>{service.title(t)}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="cost-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">Cost</p>
            <h2 id="cost-h">
              A {niche.minutes} minute {service.noun} costs {f.quote.charged} credits
            </h2>
            <p className="lede">Credits follow the exact seconds of each style. The total is rounded down, so the charge never rounds up.</p>
          </div>
          <CreditMath minutes={niche.minutes} mix={service.mix} />
          <div style={{ marginTop: 36 }}>
            <h3 style={{ marginBottom: 12 }}>Which plan covers it</h3>
            <PlanFit charged={f.quote.charged} />
            <p style={{ marginTop: 16 }}>
              Plans start at $25 for 15 credits.{" "}
              <Link href="/pricing" className="link">
                See every plan
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="faq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="faq-h" style={{ marginTop: 14 }}>
              Common questions
            </h2>
            <div style={{ marginTop: 28, display: "grid", gap: 8 }}>
              <Link className="link" href={`/services/${service.slug}`}>
                {service.name}
              </Link>
              <Link className="link" href={`/niches/${niche.slug}`}>
                Video production for {niche.channels}
              </Link>
            </div>
          </div>
          <Faq items={faqs.map((q) => ({ q: q.q, a: q.a }))} />
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="more-h">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="more-h">Related formats</h2>
          </div>
          <LinkGrid items={[...sameNiche, ...sameService]} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
