import Link from "next/link";
import { Check } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { PricingClient } from "@/components/PricingClient";
import { Crumbs, Faq, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { PRICING_FAQ } from "@/content/faqs2";
import { RETENTION_NOTICE, SITE } from "@/lib/config";
import { CREDIT_RATES, FIXED_PLANS, PLANS, STYLE_LABEL, TYPICAL_VIDEO_MINUTES, ULTRA_MAX, ULTRA_MIN, deliveryHours, fmtNum, perCredit, revisionText, ultraPrice, usd, type StyleKey } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta, serviceLd } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Pricing: six credit plans from $25",
  description: `FramesFlow plans: Basic $25 for 15 credits, Basic Plus $79 for 55, Basic Pro $199 for 155, Creator $599 for 500, Creator Pro $1,899 for 2,000, and Creator Ultra from ${usd(ultraPrice(ULTRA_MIN))} for custom credits. Updated ${SITE.updated}.`,
  path: "/pricing",
});

const STYLE_NOTES: Record<StyleKey, string> = {
  stock: "Licensed stock footage cut to your voiceover. The fastest and cheapest style.",
  clips: "Clips pulled from YouTube and the web, trimmed and matched to your voiceover.",
  anim2d: "Illustrated scenes, motion graphics and animated text built for your voiceover.",
  anim3d: "Modelled and rendered scenes. They take longer, so the delivery window is longer.",
};

export default function PricingPage() {
  const order: StyleKey[] = ["stock", "clips", "anim2d", "anim3d"];
  return (
    <>
      <JsonLd
        data={[
          serviceLd({ name: "FramesFlow video production plans", description: "Credit plans for done-for-you YouTube video production.", path: "/pricing" }),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing" },
          ]),
          faqLd(PRICING_FAQ.map((f) => ({ q: f.q, a: f.text }))),
        ]}
      />

      <section className="sec-tight" aria-labelledby="pricing-h">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Pricing" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Pricing, {SITE.updated}
            </p>
            <h1 id="pricing-h">Buy credits. Spend them on finished minutes.</h1>
            <p className="lede">
              Six plans, one-time purchases, no renewals. One credit pays for about one minute of finished video in the clip style, and each style has its own rate. Creator Ultra lets you pick your own amount.
            </p>
          </header>
          <PricingClient />
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="use-h">
        <div className="wrap">
          <div className="sec-head split">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">How credits are used</p>
              <h2 id="use-h">Four styles, four rates per finished minute</h2>
              <p className="lede">The rate depends on how the footage is made. You choose the balance of styles in the order form, and the estimate updates as you move it.</p>
            </div>
            <ButtonLink href="/credits" variant="ink">
              Open the credit guide
            </ButtonLink>
          </div>
          <div className="style-grid">
            {order.map((k) => (
              <div className="style-tile" key={k} style={{ background: "var(--bg)" }}>
                <b className="num">{fmtNum(CREDIT_RATES[k])}</b>
                <h3>{STYLE_LABEL[k]}</h3>
                <p>{STYLE_NOTES[k]}</p>
              </div>
            ))}
          </div>
          <div className="two-col" style={{ marginTop: 40 }}>
            <div className="def">
              <p>
                <strong>Mixed videos are priced by exact seconds.</strong> Each style is counted separately, the parts are added together, and the total is rounded down. A 10 minute video with 10% 2D, 30% 3D, 50% clips and 10% stock uses 13.25 credits, so 13 are deducted.
              </p>
            </div>
            <div className="def">
              <p>
                <strong>3D delivers slower than stock.</strong> A video that is all clips or stock is delivered in 6 hours. All 2D takes up to {deliveryHours({ anim2d: 100 })} hours and all 3D takes up to {deliveryHours({ anim3d: 100 })} hours. The exact window shows before you submit.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="compare" className="sec" aria-labelledby="compare-h">
        <div className="wrap">
          <div className="sec-head">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Compare plans</p>
              <h2 id="compare-h">Credits, concurrency and revisions side by side</h2>
            </div>
          </div>
          <div className="table-wrap">
            <table className="compare">
              <caption className="sr-only">Plan comparison, {SITE.updated}</caption>
              <thead>
                <tr>
                  <th scope="col">Plan</th>
                  <th scope="col" className="num">
                    Price
                  </th>
                  <th scope="col" className="num">
                    Credits
                  </th>
                  <th scope="col" className="num">
                    Per credit
                  </th>
                  <th scope="col">Videos of {TYPICAL_VIDEO_MINUTES} min</th>
                  <th scope="col">At once</th>
                  <th scope="col">Revisions</th>
                </tr>
              </thead>
              <tbody>
                {PLANS.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">{p.name}</th>
                    <td className="num">{p.priceUsd ? usd(p.priceUsd) : `from ${usd(ultraPrice(ULTRA_MIN))}`}</td>
                    <td className="num">{p.credits ? fmtNum(p.credits, 0) : `${fmtNum(ULTRA_MIN, 0)} to ${fmtNum(ULTRA_MAX, 0)}`}</td>
                    <td className="num">{p.priceUsd ? usd(perCredit(p.priceUsd, p.credits as number), 2) : `${usd(ultraPrice(ULTRA_MAX) / ULTRA_MAX, 2)} to ${usd(ultraPrice(ULTRA_MIN) / ULTRA_MIN, 2)}`}</td>
                    <td>{p.approxVideos}</td>
                    <td>{p.concurrent}</td>
                    <td>{revisionText(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint" style={{ marginTop: 14, maxWidth: "68ch" }}>
            Video counts assume {TYPICAL_VIDEO_MINUTES} minutes of mixed style per video. Revisions do not cost credits. The plan tier, concurrency and revision allowance stay active for 30 days after purchase.
          </p>
        </div>
      </section>

      <section className="sec sec-forest" aria-labelledby="inc-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">In every plan</p>
            <h2 id="inc-h" style={{ marginTop: 14 }}>
              What you get with any credit purchase
            </h2>
          </div>
          <div style={{ display: "grid", gap: 24 }}>
            <ul className="check-list">
              {[
                "A finished 16:9 video built from your voiceover and checked by a person",
                "A live 6 hour countdown for clip and stock videos, shown on screen",
                "An email with a watch and download link when the video is ready",
                "Revisions from your plan allowance, with no credit charge",
                "A refund path for unused credits within 7 days of purchase",
              ].map((t) => (
                <li key={t}>
                  <Check weight="bold" size={18} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <p className="hint">{RETENTION_NOTICE}</p>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="pfaq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Pricing questions</p>
            <h2 id="pfaq-h" style={{ marginTop: 14 }}>
              Before you pick a plan
            </h2>
            <p className="lede" style={{ marginTop: 14 }}>
              More detail is on the <Link href="/credits" className="link">credit guide</Link>, the <Link href="/legal/refund-policy" className="link">refund policy</Link> and the <Link href="/contact" className="link">contact page</Link>.
            </p>
          </div>
          <Faq items={PRICING_FAQ.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
