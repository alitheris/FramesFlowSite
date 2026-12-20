import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { Faq, JsonLd, PageHead, UpdatedLine } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { LinkGrid } from "@/components/site/SeoParts";
import { NICHES, SERVICES, comboSlug, nicheBySlug } from "@/content/seo";
import { CREDIT_RATES, STYLE_LABEL, deliveryHours, fmtNum, quoteCredits, type StyleKey } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return NICHES.map((n) => ({ slug: n.slug }));
}

const STYLES: StyleKey[] = ["clips", "stock", "anim2d", "anim3d"];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const n = nicheBySlug(slug);
  if (!n) return {};
  return pageMeta({
    title: `YouTube video production for ${n.channels}`,
    description: `Send a voiceover for your ${n.name.toLowerCase()} channel and get a finished video in about 6 hours. See which styles fit ${n.channels}, what they cost in credits and example topics.`,
    path: `/niches/${n.slug}`,
  });
}

export default async function NichePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const n = nicheBySlug(slug);
  if (!n) notFound();
  const path = `/niches/${n.slug}`;
  const faqs = [
    ...n.faqs,
    {
      q: `How much does a ${n.minutes} minute video for ${n.channels} cost?`,
      a: `It depends on the style mix. A ${n.minutes} minute video made only from clips uses ${quoteCredits(n.minutes, { clips: 100 }).charged} credits, from stock ${quoteCredits(n.minutes, { stock: 100 }).charged}, from 2D animation ${quoteCredits(n.minutes, { anim2d: 100 }).charged} and from 3D animation ${quoteCredits(n.minutes, { anim3d: 100 }).charged}. Mixed videos are priced by the exact seconds of each style.`,
    },
    { q: "Do I send a script or a voiceover?", a: "A voiceover. We build the picture from it. A script link is optional and only helps us check names and spellings." },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Niches", path: "/niches" },
            { name: n.name, path },
          ]),
          faqLd(faqs),
        ]}
      />

      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow="Niche"
            title={`YouTube video production for ${n.channels}`}
            lede={`Record your voiceover. FramesFlow turns it into a finished ${n.name.toLowerCase()} video with the footage, stock and animation this subject needs. A person checks every video before you get it.`}
            crumbs={[{ name: "Home", href: "/" }, { name: "Niches", href: "/niches" }, { name: n.name }]}
          >
            <UpdatedLine />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <ButtonLink href="/login?next=/order" magnetic>
                Start a video
              </ButtonLink>
              <ButtonLink href="/pricing" variant="line">
                See pricing
              </ButtonLink>
            </div>
          </PageHead>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="styles-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">Styles</p>
            <h2 id="styles-h">What each style does for {n.channels}</h2>
            <p className="lede">Choose the balance in the order form. Credits follow the exact seconds of each style.</p>
          </div>
          <div className="three-col" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {STYLES.map((k) => (
              <div className="def" key={k}>
                <h3>
                  {STYLE_LABEL[k]} <span className="num" style={{ color: "var(--muted)", fontWeight: 400 }}>({fmtNum(CREDIT_RATES[k])} credits per minute)</span>
                </h3>
                <p style={{ marginTop: 8 }}>{n.styles[k]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="topics-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Topics</p>
            <h2 id="topics-h" style={{ marginTop: 14 }}>
              Topics that suit this niche
            </h2>
            <p className="lede" style={{ marginTop: 14 }}>
              A typical video for {n.channels} runs about {n.minutes} minutes. These are examples of subjects creators in this niche cover.
            </p>
            <p className="callout" style={{ marginTop: 24 }}>
              {n.caution}
            </p>
          </div>
          <ul className="topic-list">
            {n.topics.map((t) => (
              <li key={t}>{t[0].toUpperCase() + t.slice(1)}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="fmt-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">Formats</p>
            <h2 id="fmt-h">Pick a format for your {n.name.toLowerCase()} channel</h2>
          </div>
          <LinkGrid
            items={SERVICES.map((s) => ({
              href: `/make/${comboSlug(s.slug, n.slug)}`,
              label: s.name,
              sub: `${quoteCredits(n.minutes, s.mix).charged} credits for ${n.minutes} minutes, about ${deliveryHours(s.mix)} hours`,
            }))}
          />
        </div>
      </section>

      <section className="sec" aria-labelledby="faq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="faq-h" style={{ marginTop: 14 }}>
              {n.name}: common questions
            </h2>
            <p style={{ marginTop: 20 }}>
              <Link href="/niches" className="link">
                Browse every niche
              </Link>
            </p>
          </div>
          <Faq items={faqs.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
