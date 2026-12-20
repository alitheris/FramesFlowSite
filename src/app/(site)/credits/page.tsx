import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { CreditCalculator } from "@/components/CreditCalculator";
import { Crumbs, Faq, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { CREDITS_FAQ } from "@/content/faqs2";
import { SITE } from "@/lib/config";
import { CREDIT_EXAMPLES, CREDIT_RATES, STYLE_LABEL, VIDEO_KEEP_DAYS, deliveryHours, fmtNum, quoteCredits, type StyleKey } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "How credits are deducted, with worked examples",
  description:
    "One FramesFlow credit is about one minute of clip video. Stock costs 0.75 per minute, clips 1, 2D 1.5 and 3D 2. Mixed videos are priced by exact seconds and rounded down: 13.25 becomes 13. Calculator included.",
  path: "/credits",
});

const ORDER: StyleKey[] = ["stock", "clips", "anim2d", "anim3d"];

function mixText(m: { clips: number; stock: number; anim2d: number; anim3d: number }) {
  const parts: string[] = [];
  if (m.clips) parts.push(`${m.clips}% clips`);
  if (m.stock) parts.push(`${m.stock}% stock`);
  if (m.anim2d) parts.push(`${m.anim2d}% 2D`);
  if (m.anim3d) parts.push(`${m.anim3d}% 3D`);
  return parts.join(", ");
}

export default function CreditsPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Credits", path: "/credits" },
          ]),
          faqLd(CREDITS_FAQ.map((f) => ({ q: f.q, a: f.text }))),
        ]}
      />

      <section className="sec-tight">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Credits" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Credit guide, {SITE.updated}
            </p>
            <h1>How credits are deducted</h1>
            <p className="lede">
              A credit is the unit FramesFlow uses to price finished video. One credit covers about one minute of clip-based video. Other styles cost more or less per minute, and the total for each video is rounded down to a whole number.
            </p>
          </header>

          <div className="two-col" style={{ marginTop: 8 }}>
            <div className="prose-ff">
              <h2 style={{ marginTop: 0 }}>Credits per finished minute</h2>
              <p>The rate depends on how the footage is made. Cheaper styles use licensed or existing footage. Animation is built from scratch.</p>
              <div className="table-wrap">
                <table className="compare">
                  <caption className="sr-only">Credits per finished minute by style</caption>
                  <thead>
                    <tr>
                      <th scope="col">Style</th>
                      <th scope="col" className="num">
                        Credits per minute
                      </th>
                      <th scope="col" className="num">
                        Delivery
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ORDER.map((k) => (
                      <tr key={k}>
                        <th scope="row">{STYLE_LABEL[k]}</th>
                        <td className="num">{fmtNum(CREDIT_RATES[k])}</td>
                        <td className="num">up to {deliveryHours({ [k]: 100 })} h</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                3D delivers more slowly than stock. A video that is all clips or all stock is delivered in 6 hours, all 2D takes up to {deliveryHours({ anim2d: 100 })} hours and all 3D takes up to {deliveryHours({ anim3d: 100 })} hours. A mixed video lands between those, and the exact window shows in the order form before you submit.
              </p>
            </div>

            <div className="prose-ff">
              <h2 style={{ marginTop: 0 }}>The formula</h2>
              <p>For each style, multiply the finished minutes in that style by its rate. Add the styles together. Round the total down.</p>
              <p className="formula">credits = floor( minutes_clips x 1 + minutes_stock x 0.75 + minutes_2D x 1.5 + minutes_3D x 2 )</p>
              <p>
                Rounding down is in your favour. A video that comes to 13.25 credits deducts 13. The minimum charge for any video is 1 credit.
              </p>
              <h3>When credits move</h3>
              <ol>
                <li>You submit an order. The estimated credits are held on your account.</li>
                <li>We deliver the video. The final amount is settled from its real length and mix, and any difference is released back to you.</li>
                <li>If an order is cancelled before delivery, the full hold is released.</li>
              </ol>
              <p>Revisions come from your plan allowance and do not use credits.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="examples-h">
        <div className="wrap">
          <div className="sec-head">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Worked examples</p>
              <h2 id="examples-h">Seven videos, priced to the second</h2>
              <p className="lede">Every figure below comes from the same function the order form uses.</p>
            </div>
          </div>
          <div style={{ display: "grid", gap: 16 }}>
            {CREDIT_EXAMPLES.map((ex) => {
              const q = quoteCredits(ex.minutes, ex.mix);
              return (
                <article key={ex.id} className="card card-surface" style={{ padding: 22, display: "grid", gap: 14, background: "var(--bg)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "baseline" }}>
                    <h3>{ex.title}</h3>
                    <p className="num" style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: 650 }}>
                      {fmtNum(q.raw, 4)} credits, {q.charged} deducted
                    </p>
                  </div>
                  <p className="hint">
                    {fmtNum(ex.minutes, 1)} minutes: {mixText(ex.mix)}. Delivery window {deliveryHours(ex.mix)} hours.
                  </p>
                  <div className="table-wrap">
                    <table className="compare">
                      <caption className="sr-only">{ex.title}: credits by style</caption>
                      <thead>
                        <tr>
                          <th scope="col">Style</th>
                          <th scope="col" className="num">
                            Share
                          </th>
                          <th scope="col" className="num">
                            Minutes
                          </th>
                          <th scope="col" className="num">
                            Rate
                          </th>
                          <th scope="col" className="num">
                            Credits
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {q.lines.map((l) => (
                          <tr key={l.key}>
                            <th scope="row">{l.label}</th>
                            <td className="num">{l.percent}%</td>
                            <td className="num">{fmtNum(l.minutes)}</td>
                            <td className="num">{fmtNum(l.rate)}</td>
                            <td className="num">{fmtNum(l.credits, 4)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p>{ex.note}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="calc-h">
        <div className="wrap">
          <div className="sec-head">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Calculator</p>
              <h2 id="calc-h">Price your own video</h2>
              <p className="lede">Set the length and move the sliders. The estimate and the delivery window update as you go.</p>
            </div>
          </div>
          <CreditCalculator />
        </div>
      </section>

      <section className="sec sec-forest" aria-labelledby="free-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Free credits</p>
            <h2 id="free-h" style={{ marginTop: 14 }}>
              Two ways to earn credits without paying
            </h2>
          </div>
          <div className="prose-ff">
            <p>
              A free sample coupon adds 1 credit to your account, enough for 1 minute of clip-based video. The Reel Runner game on the order page awards 1 credit at 5,000 points and another at every further 5,000, up to 10,000 points. After that the track is not beatable.
            </p>
            <p>
              <Link href="/free-credits">Read the free credits rules</Link>. Videos made with free credits carry the Made with FramesFlow badge, and <Link href="/free-sample">the free sample page</Link> shows it.
            </p>
            <p style={{ color: "var(--muted)" }}>Finished videos stay on our server for {VIDEO_KEEP_DAYS} days after delivery, so download them in that window.</p>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="cfaq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Credit questions</p>
            <h2 id="cfaq-h" style={{ marginTop: 14 }}>
              Short answers
            </h2>
            <div style={{ marginTop: 24 }}>
              <ButtonLink href="/pricing" variant="ink">
                See the plans
              </ButtonLink>
            </div>
          </div>
          <Faq items={CREDITS_FAQ.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
