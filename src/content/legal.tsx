import Link from "next/link";
import type { ReactNode } from "react";
import { CONTENT_DELETE_HOURS, PLAN_ACTIVE_DAYS, VIDEO_KEEP_DAYS } from "@/lib/plans";
import { SITE } from "@/lib/config";

export interface LegalSection {
  id: string;
  h: string;
  body: ReactNode;
}

export interface LegalDoc {
  slug: string;
  nav: string;
  title: string;
  description: string;
  intro: ReactNode;
  sections: LegalSection[];
}

const MAIL = (
  <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
);

const OPERATOR = `${SITE.name} is a project of ${SITE.parent}`;

export const LEGAL: LegalDoc[] = [
  /* ------------------------------ Terms ------------------------------ */
  {
    slug: "terms",
    nav: "Terms of service",
    title: "Terms of service",
    description: "The terms for using FramesFlow: accounts, credits, orders, delivery windows, revisions, content rights, refunds and limits of liability.",
    intro: (
      <p>
        These terms apply when you use {SITE.name} at {SITE.domain}. {OPERATOR}. By creating an account or placing an order you agree to them. If you do not agree, do not use the service.
      </p>
    ),
    sections: [
      {
        id: "service",
        h: "The service",
        body: (
          <p>
            {SITE.name} produces finished YouTube videos from material you send: a voiceover, plus an optional script, notes, brand colours and a reference video. We find or make the footage, edit the video and deliver a link. We do not write scripts and we do not record voiceovers.
          </p>
        ),
      },
      {
        id: "accounts",
        h: "Accounts",
        body: (
          <>
            <p>You sign in with Google or with a code sent to your email. You are responsible for activity on your account and for keeping your email account secure. You must give a real email address you control, because delivery and refund messages go there.</p>
            <p>We may block an account that breaks these terms or the acceptable use rules. We will tell you why when we can.</p>
          </>
        ),
      },
      {
        id: "credits",
        h: "Credits and plans",
        body: (
          <>
            <p>
              Plans are one-time purchases of credits. Nothing renews on its own. Your plan tier, the number of videos you can run at once and your revision allowance stay active for {PLAN_ACTIVE_DAYS} days after purchase. Credits have no cash value, cannot be transferred and cannot be exchanged for money except through the <Link href="/legal/refund-policy">refund policy</Link>.
            </p>
            <p>
              Credits per finished minute are 0.75 for stock footage, 1 for clips, 1.5 for 2D animation and 2 for 3D animation. Mixed videos are priced by exact seconds and the total is rounded down. See the <Link href="/credits">credit guide</Link>.
            </p>
          </>
        ),
      },
      {
        id: "orders",
        h: "Orders and delivery windows",
        body: (
          <>
            <p>You place an order in the order chat. When you submit, the estimated credits are held. After delivery we settle the final amount from the real length and mix of the finished video and release any difference.</p>
            <p>
              The delivery window is 6 hours for clip and stock videos and longer for animation, as shown before you submit. The window counts from the moment you submit. Standard plans run 1 video at a time. Creator Ultra runs 2 at a time. We may add time to an order and will tell you if we do.
            </p>
          </>
        ),
      },
      {
        id: "your-content",
        h: "Your content and your rights",
        body: (
          <>
            <p>You keep the rights you already have in your voiceover, script, notes and reference material. You promise that you own them or have permission to use them, and that using them to make a video does not break anyone&apos;s rights or any law.</p>
            <p>You are responsible for how you use the finished video, including YouTube&apos;s policies, copyright claims on third-party clips you ask us to use, and any disclosure YouTube requires for altered or synthetic content.</p>
          </>
        ),
      },
      {
        id: "licence",
        h: "What you receive",
        body: (
          <p>
            You receive a finished video file or link. As between you and {SITE.name}, you may publish it on your channels. Stock or licensed footage inside the video may carry the licence terms of its source. You may publish the finished video but may not extract and redistribute individual stock clips. We keep the right to show short excerpts of delivered work in our portfolio unless you ask us not to when you order.
          </p>
        ),
      },
      {
        id: "revisions",
        h: "Revisions",
        body: (
          <p>
            Revisions fix or adjust a delivered video. Basic includes 1 a month, Basic Plus 3, Basic Pro 8, Creator 15 and Creator Pro 30. Creator Ultra includes 1 per video. Revisions do not use credits. A revision is for changes to the delivered video, not for a new script or a new voiceover.
          </p>
        ),
      },
      {
        id: "retention",
        h: "Retention",
        body: (
          <p>
            Your voiceover link, notes, reference files and any script link are deleted {CONTENT_DELETE_HOURS} hours after delivery. The finished video stays on our server for {VIDEO_KEEP_DAYS} days and is then permanently deleted. Download it before then. Details are on the <Link href="/legal/data-retention">data retention page</Link>.
          </p>
        ),
      },
      {
        id: "free",
        h: "Coupons, sample credits and the game",
        body: (
          <>
            <p>
              Coupon codes follow the limits set when they were created, including expiry date, usage limits and the plans they cover. Free credits from the Reel Runner game are awarded only for scores our server verifies. We may remove credits obtained by cheating, automation or abuse of codes.
            </p>
            <p>
              Videos made with free credits carry the Made with FramesFlow badge. You may not remove, crop or cover the badge. Once your account has bought a plan, your videos are delivered without it.
            </p>
          </>
        ),
      },
      {
        id: "liability",
        h: "Warranty and liability",
        body: (
          <>
            <p>We deliver the service with reasonable care but cannot promise that a video will earn views, revenue or monetisation, or that any platform will accept it. The service is provided as it is.</p>
            <p>To the extent the law allows, our total liability for any claim about an order is limited to the amount you paid for that order. Nothing in these terms limits liability that cannot be limited by law.</p>
          </>
        ),
      },
      {
        id: "changes",
        h: "Changes and contact",
        body: (
          <p>
            We may update these terms. The date at the top shows the latest version, and material changes are announced by email or in the order chat. Questions go to {MAIL}.
          </p>
        ),
      },
    ],
  },

  /* ------------------------------ Privacy ------------------------------ */
  {
    slug: "privacy",
    nav: "Privacy policy",
    title: "Privacy policy",
    description: "What FramesFlow collects, why, who receives it, how long it is kept, and how to ask for access or deletion.",
    intro: (
      <p>
        This policy explains how {SITE.name} handles personal data. {OPERATOR}. For privacy questions write to {MAIL}.
      </p>
    ),
    sections: [
      {
        id: "collect",
        h: "What we collect",
        body: (
          <ul>
            <li>Account data: your email address and, if you use Google sign-in, your name and profile picture.</li>
            <li>Sign-in data: login times, a count of logins, your IP address and browser type for each session.</li>
            <li>Order data: titles, links, notes and reference files you send, the style mix, timestamps and status.</li>
            <li>Payment data: plan, amount, coupon and a payment reference. Card details are handled by the payment provider and never reach us.</li>
            <li>Messages: your chat with the order assistant, contact form messages and refund requests.</li>
            <li>Game data: scores and the inputs needed to verify them.</li>
            <li>Visit counts: we count visitors to our public pages without cookies. Your IP address and browser are turned into a code that changes every day and cannot be traced back to you, and only that code and a page view count are stored. Browsers that send a Do Not Track or Global Privacy Control signal are not counted.</li>
          </ul>
        ),
      },
      {
        id: "use",
        h: "Why we use it",
        body: (
          <p>We use this data to run your account, deliver orders, take payments, send service emails such as sign-in codes and delivery notices, prevent abuse, answer support and refund requests, and meet legal duties. We send marketing email only if you agree.</p>
        ),
      },
      {
        id: "share",
        h: "Who receives it",
        body: (
          <>
            <ul>
              <li>Email delivery: Zoho Mail sends our messages.</li>
              <li>Sign-in: Google, if you choose Google sign-in.</li>
              <li>Payments: Stripe, if card checkout is enabled for your purchase.</li>
              <li>Hosting and database providers that store the service.</li>
              <li>Our staff team receives each new order, including your email address, in a private team channel on Discord so the order can be worked on.</li>
              <li>Videos on our pages are embedded from YouTube using the privacy-enhanced domain, which may set cookies once you press play.</li>
            </ul>
            <p>We do not sell personal data.</p>
          </>
        ),
      },
      {
        id: "keep",
        h: "How long we keep it",
        body: (
          <p>
            Order content is deleted {CONTENT_DELETE_HOURS} hours after delivery and finished videos after {VIDEO_KEEP_DAYS} days. Account data stays until you ask us to delete the account. Records of payments are kept for as long as tax and accounting rules require. Sign-in sessions expire after 30 days.
          </p>
        ),
      },
      {
        id: "rights",
        h: "Your choices",
        body: (
          <p>
            You can ask for a copy of your data, a correction, or deletion of your account by emailing {MAIL} from the address on the account. Depending on where you live you may have further rights, including objecting to some processing and complaining to your data protection authority.
          </p>
        ),
      },
      {
        id: "security",
        h: "Security",
        body: (
          <p>Sessions use secure, HTTP-only cookies. Sign-in codes expire after 10 minutes and allow 5 attempts. Admin tools live on a separate host that requires an administrator account. No system is perfectly secure, and we will tell affected users if a breach puts their data at risk.</p>
        ),
      },
      {
        id: "children",
        h: "Children",
        body: <p>The service is for people aged 16 and over. Do not create an account if you are younger.</p>,
      },
    ],
  },

  /* ------------------------------ Refund policy ------------------------------ */
  {
    slug: "refund-policy",
    nav: "Refund policy",
    title: "Refund policy",
    description: "When FramesFlow refunds credits: unused credits within 7 days, missed delivery windows, and how to send a request.",
    intro: (
      <p>
        We want you to feel safe buying credits. This page says exactly when we refund and how to ask. To start a request use the <Link href="/refund">refund form</Link>.
      </p>
    ),
    sections: [
      {
        id: "unused",
        h: "Unused credits",
        body: <p>If you change your mind, you can ask for a refund of unused credits within 7 days of purchase. We refund the price you paid for the credits that are still on your account. Credits already used on delivered or in-progress orders are not refunded under this rule.</p>,
      },
      {
        id: "late",
        h: "Missed delivery window",
        body: <p>If we deliver after the stated window without an agreed extension, you can ask for the credits for that order to be returned or the amount refunded. If an order is cancelled before delivery, the credits held for it are released automatically.</p>,
      },
      {
        id: "quality",
        h: "Problems with a delivered video",
        body: <p>Use your revision allowance first. If the delivered video does not match the brief you submitted and a revision does not fix it, include the details in your request and a person will review it.</p>,
      },
      {
        id: "not-covered",
        h: "What is not covered",
        body: <p>Free credits from coupons or the game have no cash value and are not refunded. We do not refund because a video did not earn views or revenue, or because a platform decision affected your channel.</p>,
      },
      {
        id: "how",
        h: "How to ask and what happens next",
        body: (
          <ol>
            <li>Send the form with the email on your account, the order or purchase involved and the reason.</li>
            <li>A person reviews it and replies by email. We aim to answer within 3 business days.</li>
            <li>Approved refunds go back to the original payment method. Your bank may take a few days to show it.</li>
          </ol>
        ),
      },
    ],
  },

  /* ------------------------------ Data retention ------------------------------ */
  {
    slug: "data-retention",
    nav: "Data retention",
    title: "Data retention",
    description: `FramesFlow deletes your voiceover, notes, reference files and any script link ${CONTENT_DELETE_HOURS} hours after delivery and removes finished videos after ${VIDEO_KEEP_DAYS} days.`,
    intro: (
      <p>
        Your material is kept only as long as it is needed to make and deliver the video. This page lists each type of data and when it is deleted.
      </p>
    ),
    sections: [
      {
        id: "table",
        h: "What is deleted and when",
        body: (
          <div className="table-wrap">
            <table className="compare">
              <caption className="sr-only">Retention periods</caption>
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Deleted</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Voiceover link, notes, reference files and any script link</th>
                  <td>{CONTENT_DELETE_HOURS} hours after the video is delivered</td>
                </tr>
                <tr>
                  <th scope="row">Finished video</th>
                  <td>
                    {VIDEO_KEEP_DAYS} days after delivery, permanently
                  </td>
                </tr>
                <tr>
                  <th scope="row">Sign-in sessions</th>
                  <td>After 30 days, or when you sign out</td>
                </tr>
                <tr>
                  <th scope="row">Account, credit ledger and payment records</th>
                  <td>Kept while the account exists. Payment records are kept as long as the law requires</td>
                </tr>
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: "reminders",
        h: "Where we tell you",
        body: <p>The same notice appears in the order chat, in the delivery email and on your order page, so it is hard to miss. Download your video within {VIDEO_KEEP_DAYS} days of delivery. After that we cannot recover it.</p>,
      },
      {
        id: "revisions",
        h: "Revisions after the 2 hour mark",
        body: <p>Because source files are deleted {CONTENT_DELETE_HOURS} hours after delivery, send any new links or files with your revision request. The request form has a field for them.</p>,
      },
      {
        id: "copies",
        h: "Copies",
        body: <p>Order notices sent to our team channel and emails already sent to you cannot be recalled, but we remove order content from our own systems on the schedule above.</p>,
      },
    ],
  },

  /* ------------------------------ Cookies ------------------------------ */
  {
    slug: "cookies",
    nav: "Cookies",
    title: "Cookies",
    description: "The cookies FramesFlow sets: a sign-in session cookie, a short-lived Google sign-in cookie, and YouTube embed cookies after you press play.",
    intro: <p>We use as few cookies as we can. We do not run advertising or analytics cookies at the time of writing. We count visitors without cookies, as the privacy policy explains.</p>,
    sections: [
      {
        id: "list",
        h: "Cookies we set",
        body: (
          <div className="table-wrap">
            <table className="compare">
              <caption className="sr-only">Cookies</caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Purpose</th>
                  <th scope="col">Lifetime</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">ff_session</th>
                  <td>Keeps you signed in. Strictly necessary.</td>
                  <td>30 days</td>
                </tr>
                <tr>
                  <th scope="row">ff_oauth</th>
                  <td>Protects the Google sign-in step. Strictly necessary.</td>
                  <td>10 minutes</td>
                </tr>
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: "youtube",
        h: "YouTube embeds",
        body: <p>Videos on our pages load from the youtube-nocookie.com domain. YouTube may set its own cookies after you press play. Their use is governed by Google&apos;s policies.</p>,
      },
      {
        id: "control",
        h: "Your control",
        body: <p>You can clear cookies in your browser at any time. Without the session cookie you will be signed out.</p>,
      },
    ],
  },

  /* ------------------------------ Acceptable use ------------------------------ */
  {
    slug: "acceptable-use",
    nav: "Acceptable use",
    title: "Acceptable use policy",
    description: "What FramesFlow will not produce: illegal, infringing, deceptive, hateful or harmful material, and how we handle breaches.",
    intro: <p>This policy lists what you may not ask us to make or do. We can decline an order or block an account that breaks it.</p>,
    sections: [
      {
        id: "no",
        h: "Not allowed",
        body: (
          <ul>
            <li>Material that is illegal where you or we operate.</li>
            <li>Content that infringes copyright, trademark or other rights, including scripts or voiceovers you do not have permission to use.</li>
            <li>Sexual content involving minors, or any content that exploits or endangers children.</li>
            <li>Content that promotes violence, harassment, hate, or self-harm.</li>
            <li>Deceptive content: impersonation, fake news presented as real, scams, or videos meant to mislead about a real person.</li>
            <li>Malware, phishing or links to harmful downloads inside your notes or scripts.</li>
          </ul>
        ),
      },
      {
        id: "platforms",
        h: "Platform rules",
        body: <p>You are responsible for following YouTube&apos;s rules for the video you publish, including its requirements for disclosing altered or synthetic content and its copyright and reused content policies.</p>,
      },
      {
        id: "system",
        h: "The service itself",
        body: <p>Do not attack, probe or overload the site, use bots to play the game, share accounts, abuse coupon codes or try to reach admin tools. Abuse can lead to credit removal and a block.</p>,
      },
      {
        id: "report",
        h: "Reporting",
        body: <p>Report a concern to {MAIL}. We review reports and may remove content or block accounts.</p>,
      },
    ],
  },

  /* ------------------------------ DMCA ------------------------------ */
  {
    slug: "dmca",
    nav: "Copyright notices",
    title: "Copyright notices",
    description: "How to report a copyright concern about a video made through FramesFlow, and how to reply to a notice.",
    intro: <p>We respect rights holders. If you believe a video made with our service infringes your copyright, send us a notice and we will review it.</p>,
    sections: [
      {
        id: "send",
        h: "What to include",
        body: (
          <ol>
            <li>Your name and contact details.</li>
            <li>A description of the work you say was copied, with a link to the original.</li>
            <li>Where the infringing material appears, with the URL or order reference.</li>
            <li>A statement that you believe in good faith that the use is not authorised.</li>
            <li>A statement that the information in your notice is accurate and that you are the rights holder or authorised to act for them.</li>
            <li>Your signature, typed or written.</li>
          </ol>
        ),
      },
      {
        id: "where",
        h: "Where to send it",
        body: <p>Email {MAIL} with the subject &quot;Copyright notice&quot;.</p>,
      },
      {
        id: "after",
        h: "What we do",
        body: <p>We may remove or disable access to the material, tell the customer who ordered it, and block repeat infringers. A customer who believes a notice is wrong can send a reply explaining why, and we will consider it.</p>,
      },
    ],
  },
];

export const LEGAL_BY_SLUG: Record<string, LegalDoc> = Object.fromEntries(LEGAL.map((d) => [d.slug, d]));
