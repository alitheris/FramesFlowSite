import Link from "next/link";
import { Check } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { ChatPreview } from "@/components/site/HomeParts";
import { Crumbs, Faq, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { HOME_FAQ } from "@/content/faqs";
import { RETENTION_NOTICE, SITE } from "@/lib/config";
import { deliveryHours } from "@/lib/plans";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "How it works: order in a chat, get your video in 6 hours",
  description:
    "How FramesFlow works: sign in, press send on the pre-written first message, fill the quiz with your voiceover link and style mix, watch the 6 hour timer, then watch and download your video.",
  path: "/how-it-works",
});

const STEPS: Array<{ h: string; p: string }> = [
  { h: "Sign in with Google or email", p: "Use Google, or ask for a 6 digit code by email. There is no password to remember." },
  { h: "Buy credits", p: "Pick a plan on the pricing page. Credits are added as soon as the payment clears. Free sample codes and the game add credits too." },
  { h: "Press send on the first message", p: "The order chat opens with the message already written: I want to make a video. You cannot edit it, you just send it." },
  { h: "Fill the quiz", p: "The assistant asks for a title or topic, your voiceover link, optional notes, an optional script link and a reference video, and the balance of clips, stock and animation. It shows the credit estimate and delivery window live." },
  { h: "Watch the timer", p: "When you submit, the assistant thanks you and a countdown starts on screen. Ask the chat how much time is left whenever you like." },
  { h: "Download and request changes", p: "A person checks and reviews every video before it is delivered, so you do not get raw AI output. You get an email when it is ready. Watch it on your order page, download it, and use a revision if you want changes." },
];

export default function HowPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "How it works", path: "/how-it-works" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: "How to order a video from FramesFlow",
            totalTime: "PT6H",
            step: STEPS.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.h, text: s.p })),
          },
          faqLd(HOME_FAQ.map((f) => ({ q: f.q, a: f.text }))),
        ]}
      />

      <section className="sec-tight">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "How it works" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Process, {SITE.updated}
            </p>
            <h1>From voiceover to finished video in six steps</h1>
            <p className="lede">You bring the voiceover. We handle footage, animation and editing, a person reviews every video, and you can see the clock the whole time.</p>
          </header>
          <ol className="steps" style={{ maxWidth: 760 }}>
            {STEPS.map((s) => (
              <li key={s.h}>
                <div>
                  <h3>{s.h}</h3>
                  <p>{s.p}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec sec-forest" aria-labelledby="chat-h">
        <div className="wrap how-grid">
          <div>
            <p className="eyebrow">The order chat</p>
            <h2 id="chat-h" style={{ marginTop: 14 }}>
              A short quiz instead of a long form
            </h2>
            <ul className="check-list" style={{ marginTop: 24 }}>
              {[
                "Step 1 of 3: title or topic, length, voiceover link",
                "Step 2 of 3: notes, brand colours and a reference video",
                "Step 3 of 3: the balance of YouTube clips, stock and animation",
                "Each error says what to fix, and your answers stay while you fix it",
              ].map((t) => (
                <li key={t}>
                  <Check weight="bold" size={18} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <ChatPreview />
        </div>
      </section>

      <section className="sec" aria-labelledby="rules-h">
        <div className="wrap">
          <div className="sec-head">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Good to know</p>
              <h2 id="rules-h">Timing, limits and what we keep</h2>
            </div>
          </div>
          <div className="three-col">
            <div className="def">
              <h3>Delivery windows</h3>
              <p style={{ marginTop: 8 }}>
                Clip and stock videos: 6 hours. All 2D: up to {deliveryHours({ anim2d: 100 })} hours. All 3D: up to {deliveryHours({ anim3d: 100 })} hours. The window counts from the moment you submit.
              </p>
            </div>
            <div className="def">
              <h3>Videos at a time</h3>
              <p style={{ marginTop: 8 }}>
                Standard plans run 1 video at a time. If you start a second one, the chat tells you to wait or move to <Link href="/pricing#ultra" className="link">Creator Ultra</Link>, which runs 2 at once.
              </p>
            </div>
            <div className="def">
              <h3>Retention</h3>
              <p style={{ marginTop: 8 }}>{RETENTION_NOTICE}</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 36 }}>
            <ButtonLink href="/login?next=/order" magnetic>
              Start a video
            </ButtonLink>
            <ButtonLink href="/credits" variant="line">
              How credits work
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="hfaq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="hfaq-h" style={{ marginTop: 14 }}>
              Common questions
            </h2>
          </div>
          <Faq items={HOME_FAQ.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <CloseCta />
    </>
  );
}
