import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, X } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { Faq, JsonLd, PageHead, UpdatedLine } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { CreditMath, LinkGrid, PlanFit } from "@/components/site/SeoParts";
import { NICHES, RATE_TABLE, SERVICES, comboSlug, mixSentence, serviceBySlug, type Service } from "@/content/seo";
import { deliveryHours, fmtNum, quoteCredits } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta, serviceLd } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

const EXAMPLE_MINUTES = 10;

function sharedFaqs(s: Service): Array<{ q: string; a: string }> {
  const h = deliveryHours(s.mix);
  const q = quoteCredits(EXAMPLE_MINUTES, s.mix);
  return [
    { q: `How long does a ${s.noun} take?`, a: `The usual mix for this format is delivered within ${h} hours. The clock starts when you submit the order and you can watch it count down in the order chat.` },
    { q: `What do I need to send for a ${s.noun}?`, a: "A link to your voiceover, a title or topic and the length. A script link, notes, brand colours and a reference video are optional." },
    { q: `How many credits does a ${EXAMPLE_MINUTES} minute ${s.noun} use?`, a: `With the usual mix of ${mixSentence(s.mix)}, it uses ${fmtNum(q.raw)} credits exactly and is charged ${q.charged}, because the total is rounded down.` },
    { q: "Does a person check the video?", a: "Yes. A person reviews every video before it reaches you, so you do not receive raw AI output." },
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = serviceBySlug(slug);
  if (!s) return {};
  const h = deliveryHours(s.mix);
  return pageMeta({
    title: `${s.name}: from your voiceover in ${h} hours`,
    description: `${s.name} built from your voiceover and delivered in about ${h} hours. Priced in credits, every video checked by a person. Plans from $25.`,
    path: `/services/${s.slug}`,
  });
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = serviceBySlug(slug);
  if (!s) notFound();
  const path = `/services/${s.slug}`;
  const h = deliveryHours(s.mix);
  const q = quoteCredits(EXAMPLE_MINUTES, s.mix);
  const faqs = [...s.faqs, ...sharedFaqs(s)];
  const related = s.related.map((r) => serviceBySlug(r)).filter((x): x is Service => !!x);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Services", path: "/services" },
            { name: s.name, path },
          ]),
          serviceLd({ name: s.name, description: s.what, path }),
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: `How to get a ${s.noun} made by FramesFlow`,
            totalTime: `PT${h}H`,
            step: s.steps.map((t, i) => ({ "@type": "HowToStep", position: i + 1, text: t })),
          },
          faqLd(faqs),
        ]}
      />

      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow="Service"
            title={s.name}
            lede={s.what}
            crumbs={[{ name: "Home", href: "/" }, { name: "Services", href: "/services" }, { name: s.name }]}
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
          <div className="def" style={{ marginTop: 8 }}>
            <p>{s.definition}</p>
          </div>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="fit-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">Fit</p>
            <h2 id="fit-h">Who this is for, and who it is not for</h2>
          </div>
          <div className="two-col">
            <div>
              <h3 style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <Check weight="bold" size={20} aria-hidden /> Best for
              </h3>
              <p style={{ marginTop: 10 }}>{s.bestFor}</p>
            </div>
            <div>
              <h3 style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <X weight="bold" size={20} aria-hidden /> Not for
              </h3>
              <p style={{ marginTop: 10 }}>{s.notFor}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="steps-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Process</p>
            <h2 id="steps-h" style={{ marginTop: 14 }}>
              How a {s.noun} gets made
            </h2>
            <p className="lede" style={{ marginTop: 14 }}>
              Delivery for the usual mix is {h} hours. A person reviews every video before you see it.
            </p>
          </div>
          <ol className="steps" style={{ marginTop: 0 }}>
            {s.steps.map((t) => (
              <li key={t}>
                <div>
                  <p style={{ color: "var(--fg)", marginTop: 0 }}>{t}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="cost-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">Cost</p>
            <h2 id="cost-h">What a {EXAMPLE_MINUTES} minute {s.noun} costs in credits</h2>
            <p className="lede">
              A typical {s.noun} uses {mixSentence(s.mix)}. Credits follow the exact seconds of each style, and the total is rounded down.
            </p>
          </div>
          <CreditMath minutes={EXAMPLE_MINUTES} mix={s.mix} />
          <div style={{ marginTop: 36 }}>
            <h3 style={{ marginBottom: 12 }}>Which plan covers it</h3>
            <PlanFit charged={q.charged} />
          </div>
          <div style={{ marginTop: 36 }}>
            <h3 style={{ marginBottom: 12 }}>Credit rates, per finished minute</h3>
            <ul className="tag-row">
              {RATE_TABLE.map((r) => (
                <li key={r.key} className="chip">
                  {r.label}: {fmtNum(r.rate)}
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 16 }}>
              <Link href="/credits" className="link">
                How credits work
              </Link>{" "}
              and{" "}
              <Link href="/pricing" className="link">
                every plan and price
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="niche-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">By niche</p>
            <h2 id="niche-h">{s.name} for your niche</h2>
          </div>
          <LinkGrid items={NICHES.map((n) => ({ href: `/make/${comboSlug(s.slug, n.slug)}`, label: `For ${n.channels}`, sub: `${n.minutes} minute example` }))} />
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="faq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="faq-h" style={{ marginTop: 14 }}>
              {s.name}: common questions
            </h2>
            {related.length ? (
              <div style={{ marginTop: 28 }}>
                <p className="label" style={{ marginBottom: 10 }}>
                  Related services
                </p>
                <ul style={{ display: "grid", gap: 8 }}>
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link className="link" href={`/services/${r.slug}`}>
                        {r.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <Faq items={faqs.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
