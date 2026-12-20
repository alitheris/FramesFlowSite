import Image from "next/image";
import Link from "next/link";
import { Check, X } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { Faq, JsonLd, PageHead, UpdatedLine } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { PLAN_BY_ID, deliveryHours, usd } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Free sample video and the Made with FramesFlow badge",
  description: "Get 1 free credit, enough for 1 minute of video made from your voiceover. Free sample videos carry the Made with FramesFlow badge. Any paid plan removes it.",
  path: "/free-sample",
});

const basic = PLAN_BY_ID.basic;
const clipHours = deliveryHours({ clips: 100 });
const revisionRange = `${basic.revisions.count} a month on Basic up to ${PLAN_BY_ID["creator-pro"].revisions.count} a month on Creator Pro, and 1 per video on Creator Ultra`;

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Is a free sample made the same way as a paid video?",
    a: "Yes. It goes through the same production and the same human review. The differences are the badge on the finished video and that a sample comes without revisions.",
  },
  {
    q: "Can I remove the badge myself?",
    a: "No. The badge is a condition of the free sample, so cropping or covering it is not allowed. A paid plan removes it properly.",
  },
  {
    q: "Which plan removes the badge?",
    a: `Any of them. ${basic.name} is the smallest at ${usd(basic.priceUsd ?? 25)} for ${basic.credits} credits. Once your account has bought a plan, your videos are delivered without the badge.`,
  },
  {
    q: "Do credits from the Reel Runner game carry the badge too?",
    a: "Yes. Free credits from the game and from sample coupons are treated the same way. The badge applies until your account has bought a plan.",
  },
];

const BADGE_ALT = "The Made with FramesFlow badge: a lime square with the letters ff, next to the words Made with FramesFlow";

export default function FreeSamplePage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Free sample", path: "/free-sample" },
          ]),
          faqLd(FAQS),
        ]}
      />

      <section className="sec-tight">
        <div className="wrap">
          <PageHead
            eyebrow="Free sample"
            title="Try one minute of video before you pay"
            lede="A free sample is 1 credit, enough for 1 minute of clip-based video made from your voiceover. A person checks it before it reaches you. Free sample videos carry the Made with FramesFlow badge, and any paid plan removes it."
            crumbs={[{ name: "Home", href: "/" }, { name: "Free sample" }]}
          >
            <UpdatedLine />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <ButtonLink href="/contact" magnetic>
                Ask for a sample code
              </ButtonLink>
              <ButtonLink href="/free-credits" variant="line">
                Earn credits in Reel Runner
              </ButtonLink>
            </div>
          </PageHead>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="inc-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">The sample</p>
            <h2 id="inc-h">What a free sample gives you</h2>
            <p className="lede">One credit buys one minute at the clip rate of 1 credit per minute. You send a voiceover and we build the picture.</p>
          </div>
          <div className="two-col">
            <div>
              <h3 style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <Check weight="bold" size={20} aria-hidden /> Included
              </h3>
              <ul className="check-list" style={{ marginTop: 14 }}>
                <li>
                  <Check weight="bold" size={18} aria-hidden />
                  <span>1 minute of clip-based video made from your voiceover</span>
                </li>
                <li>
                  <Check weight="bold" size={18} aria-hidden />
                  <span>A review by a person before delivery, so you do not get raw AI output</span>
                </li>
                <li>
                  <Check weight="bold" size={18} aria-hidden />
                  <span>Delivery within {clipHours} hours, with the timer on screen in your order chat</span>
                </li>
                <li>
                  <Check weight="bold" size={18} aria-hidden />
                  <span>An email when the video is ready</span>
                </li>
              </ul>
            </div>
            <div>
              <h3 style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <X weight="bold" size={20} aria-hidden /> Not included
              </h3>
              <ul className="check-list" style={{ marginTop: 14 }}>
                <li>
                  <X weight="bold" size={18} aria-hidden />
                  <span>A video without the badge, which needs a paid plan</span>
                </li>
                <li>
                  <X weight="bold" size={18} aria-hidden />
                  <span>Revisions, which come with the paid plans</span>
                </li>
                <li>
                  <X weight="bold" size={18} aria-hidden />
                  <span>More than 1 video at a time</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sec-ink" aria-labelledby="badge-h">
        <div className="wrap two-col" style={{ alignItems: "center" }}>
          <div>
            <p className="eyebrow">The badge</p>
            <h2 id="badge-h" style={{ marginTop: 14 }}>
              This badge is on every free sample video
            </h2>
            <p className="lede" style={{ marginTop: 14 }}>
              It is how a sample is told apart from a paid video. To get a video without it, buy a plan. Once your account has bought one, every video you order is delivered clean.
            </p>
            <div style={{ marginTop: 24 }}>
              <ButtonLink href="/pricing" variant="lime" magnetic>
                Remove the badge: see plans
              </ButtonLink>
            </div>
          </div>
          <Image src="/brand/made-with-framesflow.webp" alt={BADGE_ALT} width={1000} height={333} sizes="(max-width: 860px) 100vw, 560px" style={{ width: "100%", height: "auto", borderRadius: "var(--r-3)" }} priority />
        </div>
      </section>

      <section className="sec" aria-labelledby="cmp-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow">Compare</p>
            <h2 id="cmp-h">Free sample or paid plan</h2>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">What you get</th>
                  <th scope="col">Free sample</th>
                  <th scope="col">Paid plan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Made with FramesFlow badge</th>
                  <td>On the video</td>
                  <td>None</td>
                </tr>
                <tr>
                  <th scope="row">Credits</th>
                  <td>1 from a sample code, plus any you earn in the game</td>
                  <td>15 to 2,000, or 100 to 4,000 on Creator Ultra</td>
                </tr>
                <tr>
                  <th scope="row">Revisions</th>
                  <td>None</td>
                  <td>{revisionRange}</td>
                </tr>
                <tr>
                  <th scope="row">Videos at once</th>
                  <td>1</td>
                  <td>1, or 2 on Creator Ultra</td>
                </tr>
                <tr>
                  <th scope="row">Delivery for clip videos</th>
                  <td>{clipHours} hours</td>
                  <td>{clipHours} hours</td>
                </tr>
                <tr>
                  <th scope="row">Checked by a person</th>
                  <td>Yes</td>
                  <td>Yes</td>
                </tr>
                <tr>
                  <th scope="row">Price</th>
                  <td>Free</td>
                  <td>From {usd(basic.priceUsd ?? 25)} for {basic.credits} credits</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="how-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Get one</p>
            <h2 id="how-h" style={{ marginTop: 14 }}>
              How to get your free sample
            </h2>
          </div>
          <ol className="steps" style={{ marginTop: 0 }}>
            <li>
              <div>
                <h3>Ask for a code</h3>
                <p>
                  Write to us on the <Link href="/contact" className="link">contact page</Link> and ask for a sample coupon. Credits you earn in the Reel Runner game count as free credits too.
                </p>
              </div>
            </li>
            <li>
              <div>
                <h3>Redeem it</h3>
                <p>Sign in and paste the code on your dashboard. The chat answers: You have unblocked 1 minute of free sample video.</p>
              </div>
            </li>
            <li>
              <div>
                <h3>Send your voiceover</h3>
                <p>Say I want to make a video in the order chat, fill in the short form with your voiceover link and press Submit order.</p>
              </div>
            </li>
            <li>
              <div>
                <h3>Get the video</h3>
                <p>The {clipHours} hour timer starts when you submit. You get an email when the video is ready, with the badge on it.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="sec" aria-labelledby="faq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="faq-h" style={{ marginTop: 14 }}>
              Free sample questions
            </h2>
            <p style={{ marginTop: 20 }}>
              <Link href="/free-credits" className="link">
                Read the free credits rules
              </Link>
            </p>
          </div>
          <Faq items={FAQS.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
