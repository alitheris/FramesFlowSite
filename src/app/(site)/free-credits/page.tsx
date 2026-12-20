import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { Crumbs, Faq, JsonLd } from "@/components/site/Bits";
import { CloseCta } from "@/components/site/SiteChrome";
import { SITE } from "@/lib/config";
import { GAME_DAILY_CAP, GAME_IMPOSSIBLE_AFTER, GAME_STEP_POINTS } from "@/lib/game/rules";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Free credits: Reel Runner game and sample coupons",
  description: `Earn free FramesFlow credits by playing Reel Runner: 1 credit at ${GAME_STEP_POINTS.toLocaleString("en-US")} points, 2 at ${GAME_IMPOSSIBLE_AFTER.toLocaleString("en-US")}. Free sample coupons add 1 credit for 1 minute of video.`,
  path: "/free-credits",
});

const FAQ = [
  {
    q: "How many free credits can I earn from the game?",
    text: `One credit for every ${GAME_STEP_POINTS.toLocaleString("en-US")} points in a single run. A run that reaches ${GAME_IMPOSSIBLE_AFTER.toLocaleString("en-US")} points earns 2. After that the track cannot be cleared. Each account can earn up to ${GAME_DAILY_CAP} credits from the game in 24 hours.`,
  },
  {
    q: "Is the score checked?",
    text: "Yes. The browser records your jumps and our server replays them on the same track before it awards credits. A score that does not replay is rejected, so edited scores earn nothing.",
  },
  {
    q: "What does a free sample coupon do?",
    text: "A sample coupon adds 1 credit to your account, which covers 1 minute of clip-based video. When you redeem it the chat says: You have unblocked 1 minute of free sample video.",
  },
  {
    q: "Do free credits expire or get refunded?",
    text: "Free credits have no cash value and are not refunded. They stay on your account until you use them.",
  },
];

export default function FreeCreditsPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Free credits", path: "/free-credits" },
          ]),
          faqLd(FAQ.map((f) => ({ q: f.q, a: f.text }))),
        ]}
      />
      <section className="sec-tight">
        <div className="wrap">
          <header className="page-head" style={{ paddingTop: 0 }}>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Free credits" }]} />
            <p className="eyebrow" style={{ marginBottom: 14 }}>
              Earn free credits
            </p>
            <h1>Play Reel Runner, earn credits</h1>
            <p className="lede">
              A pixel robot runs along a strip of film. Press space, tap the track or press the screen to jump the cracks. Every {GAME_STEP_POINTS.toLocaleString("en-US")} points in one run earns 1 credit. The game sits above the chat on the order page.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <ButtonLink href="/login?next=/order" magnetic>
                Open the game
              </ButtonLink>
              <ButtonLink href="/pricing" variant="line">
                Or buy credits
              </ButtonLink>
            </div>
          </header>

          <div className="three-col" style={{ marginTop: 16 }}>
            <div className="stat-tile">
              <b className="num">{GAME_STEP_POINTS.toLocaleString("en-US")}</b>
              <span>points for 1 credit</span>
            </div>
            <div className="stat-tile">
              <b className="num">{GAME_IMPOSSIBLE_AFTER.toLocaleString("en-US")}</b>
              <span>points for 2 credits, and the track cannot be cleared after this</span>
            </div>
            <div className="stat-tile">
              <b className="num">{GAME_DAILY_CAP} per day</b>
              <span>most credits one account can earn from the game</span>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sec-mist" aria-labelledby="rules-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Rules</p>
            <h2 id="rules-h" style={{ marginTop: 14 }}>
              How the game and the credits work
            </h2>
          </div>
          <div className="prose-ff">
            <ol>
              <li>Sign in and open the order page. The game is above the chat box.</li>
              <li>Jump the cracks in the film. The track speeds up and the cracks get wider and closer.</li>
              <li>At {GAME_STEP_POINTS.toLocaleString("en-US")} points you earn 1 credit. At {GAME_IMPOSSIBLE_AFTER.toLocaleString("en-US")} you earn 2. Past that, the cracks are wider than any jump.</li>
              <li>When a run ends, the server replays your jumps and adds the credits if the score is real.</li>
              <li>Up to {GAME_DAILY_CAP} credits a day can come from the game. Credits appear on your dashboard and in the chat.</li>
            </ol>
            <p>
              Another way to start free: ask us for a sample coupon on the <Link href="/contact">contact page</Link>, then redeem it on your dashboard. It adds 1 credit, enough for 1 minute of video.
            </p>
            <p>
              Videos made with free credits carry the Made with FramesFlow badge. Any paid plan removes it. <Link href="/free-sample">See how the free sample works</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="gfaq-h">
        <div className="wrap two-col">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 id="gfaq-h" style={{ marginTop: 14 }}>
              Free credit questions
            </h2>
            <p className="hint" style={{ marginTop: 14 }}>
              {SITE.name} may remove credits gained by bots or edited requests. See the <Link href="/legal/acceptable-use" className="link">acceptable use policy</Link>.
            </p>
          </div>
          <Faq items={FAQ.map((f) => ({ q: f.q, a: <p>{f.text}</p> }))} />
        </div>
      </section>
      <CloseCta />
    </>
  );
}
