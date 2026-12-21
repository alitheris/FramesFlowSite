import { ArrowRight, Check, UserCheck } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { FilmPlayer } from "@/components/FilmPlayer";
import { ResultsGallery } from "@/components/ResultsGallery";
import { InView } from "@/components/site/HomeParts";
import { Hero2, HowSteps, SampleStage } from "@/components/site/HomeV2";
import { CloseCta } from "@/components/site/SiteChrome";
import { Faq, JsonLd } from "@/components/site/Bits";
import { HOME_FAQ } from "@/content/faqs";
import { WORK } from "@/content/work";
import { RESULTS } from "@/content/results";
import { CREDIT_RATES, FIXED_PLANS, STYLE_LABEL, ULTRA_MAX, ULTRA_MIN, deliveryHours, fmtNum, perCredit, ultraPrice, usd, type StyleKey } from "@/lib/plans";
import { faqLd, homeLd, pageMeta } from "@/lib/seo";
import { KUKULABS_URL } from "@/lib/links";
import { SITE, absUrl } from "@/lib/config";

const INTRO_LD = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: "FramesFlow intro: how an order works",
  description: "A 50 second film showing how a FramesFlow order works: send a voiceover, pick the footage mix, we edit to your voice, a person reviews the video, and it is delivered in 6 hours.",
  thumbnailUrl: absUrl("/video/framesflow-intro-poster.webp"),
  contentUrl: absUrl("/video/framesflow-intro.mp4"),
  uploadDate: "2026-12-22",
  duration: "PT50S",
  publisher: { "@id": absUrl("/#organization") },
};

export const metadata = pageMeta({
  title: `${SITE.name}: YouTube video production from your voiceover, delivered in 6 hours`,
  description: "Send a voiceover, get a finished YouTube video in 6 hours. Clips, stock, 2D and 3D animation. A person reviews every video. Plans from $25.",
  path: "/",
  absolute: true,
});

export default function Home() {
  const ruler = (Object.keys(CREDIT_RATES) as StyleKey[]).sort((a, b) => CREDIT_RATES[a] - CREDIT_RATES[b]);
  return (
    <>
      <JsonLd data={[homeLd(), faqLd(HOME_FAQ.map((f) => ({ q: f.q, a: f.text }))), INTRO_LD]} />

      {/* 1. Hero: work first, then the order console */}
      <Hero2 items={WORK} />

      {/* 1b. Intro film */}
      <section id="intro" className="sec sec-forest" aria-labelledby="intro-h">
        <div className="wrap">
          <div className="sec-head split">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Intro film</p>
              <h2 id="intro-h">How an order works, in 50 seconds</h2>
              <p className="lede">Send a voiceover, pick your footage mix, and a person reviews the finished video before it reaches you.</p>
            </div>
            <Link href="/how-it-works" className="link-arrow">
              Read the steps <ArrowRight weight="bold" size={16} />
            </Link>
          </div>
          <div className="frame raise">
            <FilmPlayer webm="/video/framesflow-intro.webm" mp4="/video/framesflow-intro.mp4" poster="/video/framesflow-intro-poster.webp" title="FramesFlow intro: how an order works" durationHint={50} />
          </div>
        </div>
      </section>

      {/* 2. Human review */}
      <section id="human" className="sec sec-lime" aria-labelledby="human-h">
        <div className="wrap human-grid">
          <div>
            <p className="eyebrow">Quality control</p>
            <h2 id="human-h" style={{ marginTop: 14 }}>
              No AI slop. A person reviews every video before you see it.
            </h2>
            <p className="lede" style={{ marginTop: 16 }}>
              AI tools generate. We produce. Every video is checked and reviewed by a human before it is delivered, so you receive edited work and not raw output.
            </p>
            <ul className="human-list">
              <li>
                <Check weight="bold" size={20} aria-hidden />
                <span>A person checks the finished video before delivery.</span>
              </li>
              <li>
                <Check weight="bold" size={20} aria-hidden />
                <span>Revisions are included on every plan if something needs to change.</span>
              </li>
            </ul>
            <div style={{ marginTop: 28 }}>
              <ButtonLink href="/how-it-works" variant="ink">
                See how an order works
              </ButtonLink>
            </div>
          </div>
          <ol className="pipe" aria-label="What happens to every order">
            <li data-s="done">
              <span className="pipe-dot">
                <Check weight="bold" size={16} aria-hidden />
              </span>
              <div>
                <b>Voiceover received</b>
                <p>You send a link and choose the footage mix.</p>
              </div>
            </li>
            <li data-s="done">
              <span className="pipe-dot">
                <Check weight="bold" size={16} aria-hidden />
              </span>
              <div>
                <b>Footage, animation and edit</b>
                <p>Cut to your narration with clips, stock, 2D or 3D.</p>
              </div>
            </li>
            <li data-s="now">
              <span className="pipe-dot">
                <UserCheck weight="fill" size={18} aria-hidden />
              </span>
              <div>
                <b>
                  Human review <span className="pipe-tag">Every video</span>
                </b>
                <p>A person checks and reviews the finished video.</p>
              </div>
            </li>
            <li data-s="next">
              <span className="pipe-dot">4</span>
              <div>
                <b>Delivered</b>
                <p>You get an email, then watch or download it from your order page.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* 3. Samples */}
      <section className="sec" aria-labelledby="work-h">
        <div className="wrap">
          <div className="sec-head split">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Our work</p>
              <h2 id="work-h">Finished videos, edited to the voiceover</h2>
              <p className="lede">Each sample starts without sound. Press the sound button to hear it.</p>
            </div>
            <Link href="/work" className="link-arrow">
              All work <ArrowRight weight="bold" size={16} />
            </Link>
          </div>
          <SampleStage items={WORK} />
        </div>
      </section>

      {/* 4. How it works */}
      <section className="sec sec-forest" aria-labelledby="how-h">
        <div className="wrap">
          <div style={{ display: "grid", gap: 14, marginBottom: 48 }}>
            <p className="eyebrow">How it works</p>
            <h2 id="how-h">Order in a chat. Track it with a timer.</h2>
          </div>
          <HowSteps item={WORK[0]} />
          <div style={{ marginTop: 36 }}>
            <ButtonLink href="/how-it-works" variant="line">
              See the full process
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 5. Credits */}
      <section className="sec sec-mist" aria-labelledby="credits-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Credits</p>
            <h2 id="credits-h" style={{ marginTop: 14 }}>
              You pay for finished minutes, and each style has its own rate.
            </h2>
            <p className="lede" style={{ marginTop: 16 }}>
              Mixed videos are priced by the exact seconds of each style. A 10 minute video with 50% clips, 30% 3D, 10% 2D and 10% stock uses 13.25 credits. We deduct 13.
            </p>
            <div style={{ marginTop: 24 }}>
              <ButtonLink href="/credits" variant="ink">
                See worked examples
              </ButtonLink>
            </div>
          </div>
          <InView>
            <div className="ruler" aria-label="Credits per finished minute">
              {ruler.map((k, i) => (
                <div className="ruler-row" key={k} style={{ ["--i" as string]: i }}>
                  <b>{STYLE_LABEL[k]}</b>
                  <div className="ruler-bar" aria-hidden>
                    <span style={{ ["--w" as string]: `${(CREDIT_RATES[k] / 2) * 100}%`, ["--i" as string]: i }} />
                  </div>
                  <span className="ruler-val num">{fmtNum(CREDIT_RATES[k])}</span>
                </div>
              ))}
              <p className="hint">Credits per finished minute. Delivery for 3D-heavy videos takes up to {deliveryHours({ anim3d: 100 })} hours.</p>
            </div>
          </InView>
        </div>
      </section>

      {/* 6. Pricing */}
      <section className="sec" aria-labelledby="pricing-h">
        <div className="wrap">
          <div className="sec-head split">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Pricing</p>
              <h2 id="pricing-h">Six plans. Pick credits, not a subscription.</h2>
              <p className="lede">Every plan delivers in 6 hours for clip and stock videos and includes revisions.</p>
            </div>
            <ButtonLink href="/pricing" variant="ink">
              Compare plans
            </ButtonLink>
          </div>
          <table className="plan-table">
            <caption className="sr-only">FramesFlow plans, December 2026</caption>
            <thead>
              <tr>
                <th scope="col">Plan</th>
                <th scope="col">Price</th>
                <th scope="col">Credits</th>
                <th scope="col">Videos</th>
                <th scope="col">Per credit</th>
                <th scope="col">At once</th>
              </tr>
            </thead>
            <tbody>
              {FIXED_PLANS.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="plan-name">
                    {p.name}
                  </th>
                  <td className="plan-price num">{usd(p.priceUsd as number)}</td>
                  <td className="num">{p.credits}</td>
                  <td>{p.approxVideos}</td>
                  <td className="num">{usd(perCredit(p.priceUsd as number, p.credits as number), 2)}</td>
                  <td>{p.concurrent}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" className="plan-name">
                  Creator Ultra
                </th>
                <td className="plan-price num">from {usd(ultraPrice(ULTRA_MIN))}</td>
                <td className="num">
                  {ULTRA_MIN} to {fmtNum(ULTRA_MAX, 0)}
                </td>
                <td>you choose</td>
                <td className="num">
                  {usd(ultraPrice(ULTRA_MIN) / ULTRA_MIN, 2)} to {usd(ultraPrice(ULTRA_MAX) / ULTRA_MAX, 2)}
                </td>
                <td>2</td>
              </tr>
            </tbody>
          </table>
          <p className="hint" style={{ marginTop: 14 }}>
            Videos are estimated at 8 minutes of mixed style each. Prices in US dollars, December 2026.
          </p>
        </div>
      </section>

      {/* 7. Results, shown only once real screenshots exist */}
      {RESULTS.length > 0 ? (
        <section className="sec sec-ink" aria-labelledby="results-h">
          <div className="wrap">
            <div className="sec-head split">
              <div style={{ display: "grid", gap: 14 }}>
                <p className="eyebrow">Results</p>
                <h2 id="results-h">Real numbers from YouTube Analytics</h2>
                <p className="lede">Screenshots from YouTube Studio. Press one to see it full size.</p>
              </div>
              <Link href="/results" className="link-arrow">
                All results <ArrowRight weight="bold" size={16} />
              </Link>
            </div>
            <ResultsGallery items={RESULTS} variant="compact" />
          </div>
        </section>
      ) : null}

      {/* 8. Partner */}
      <section className="sec sec-forest" aria-labelledby="kuku-h">
        <div className="wrap kuku-grid">
          <div>
            <p className="eyebrow">Official partner</p>
            <h2 id="kuku-h" style={{ marginTop: 14 }}>
              No voiceover yet? Make one with KukuLabs.
            </h2>
            <p className="lede" style={{ marginTop: 16 }}>
              KukuLabs makes AI voiceovers. Make yours at kukulabs.online, then paste the link into your FramesFlow order.
            </p>
            <div className="kuku-actions">
              <ButtonLink href={KUKULABS_URL} target="_blank" rel="noopener noreferrer">
                Open kukulabs.online
              </ButtonLink>
              <ButtonLink href="/partners/kukulabs" variant="line">
                About the partnership
              </ButtonLink>
            </div>
          </div>
          <div className="flow2">
            <div className="flow2-node">
              <small>Step 1</small>
              <b>KukuLabs</b>
              <span>kukulabs.online</span>
              <p>Make the AI voiceover.</p>
            </div>
            <ArrowRight size={28} weight="bold" aria-hidden />
            <div className="flow2-node">
              <small>Step 2</small>
              <b>FramesFlow</b>
              <span>framesflow.online</span>
              <p>Send the voiceover, get the finished video.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="sec sec-mist" aria-labelledby="faq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="faq-h" style={{ marginTop: 14 }}>
              Answers before you order
            </h2>
            <div className="callout" style={{ marginTop: 28 }}>
              <h3>Something else to ask?</h3>
              <p style={{ color: "var(--muted)" }}>Write to {SITE.contactEmail} or use the contact form. For order status, use the timer on your order page.</p>
              <Link href="/contact" className="link-arrow" style={{ marginTop: 10 }}>
                Contact us <ArrowRight weight="bold" size={16} />
              </Link>
            </div>
          </div>
          <Faq items={HOME_FAQ.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
