import { LEGAL } from "@/content/legal";
import { NICHES, SERVICES } from "@/content/seo";
import { SITE, absUrl } from "@/lib/config";
import { onAdminHost } from "@/lib/http";
import {
  CONTENT_DELETE_HOURS,
  CREDIT_RATES,
  FIXED_PLANS,
  STYLE_LABEL,
  ULTRA_MAX,
  ULTRA_MIN,
  VIDEO_KEEP_DAYS,
  revisionText,
  ultraPrice,
  usd,
  type StyleKey,
} from "@/lib/plans";

export const dynamic = "force-dynamic";

/** A plain-text summary for AI assistants and crawlers. Every number comes from the same modules the site uses. */
export function GET(req: Request) {
  if (onAdminHost(req)) return new Response("Not found", { status: 404 });

  const styles = (Object.keys(CREDIT_RATES) as StyleKey[]).map((k) => `- ${STYLE_LABEL[k]}: ${CREDIT_RATES[k]} credits per finished minute`);
  const plans = FIXED_PLANS.map((p) => `- ${p.name}: ${usd(p.priceUsd as number)} for ${p.credits} credits, ${p.concurrent} video at a time, ${revisionText(p)}`);

  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.name} is a done-for-you video production service for YouTube creators. You send a finished voiceover, the team builds the video, and a person checks every video before it is delivered. ${SITE.name} is a project of ${SITE.parent}.`,
    "",
    "## What it does",
    "",
    "- Input: a finished voiceover. A script link is optional.",
    "- Output: a long-form 16:9 MP4 video built from clips, stock footage, 2D animation or 3D animation.",
    "- Delivery: 6 hours for clips and stock footage. Videos with 2D or 3D animation get a longer window, up to 18 hours for an all-3D video.",
    "- Quality: no AI slop. Every video is checked and reviewed by a human.",
    "- Not offered: face-to-camera videos, vlogs, live streams, and videos with no voiceover.",
    "",
    "## Pricing",
    "",
    "Videos are paid for in credits. Credits do not expire. Plans are one-time purchases.",
    "",
    ...plans,
    `- Creator Ultra: ${ULTRA_MIN} to ${ULTRA_MAX} credits in steps of 100, from ${usd(ultraPrice(ULTRA_MIN))}, 2 videos at a time, 1 revision per video`,
    "",
    "Credit rates:",
    "",
    ...styles,
    "",
    "A video that mixes styles is priced by the exact seconds of each style, and the total is rounded down.",
    "",
    "## Free sample",
    "",
    "A new account can get one free minute of clip video with a sample code, or earn credits in the Reel Runner game. Free-sample videos carry a Made with FramesFlow badge. Buying any plan removes it.",
    "",
    `- [Free sample](${absUrl("/free-sample")})`,
    `- [Earn free credits](${absUrl("/free-credits")})`,
    "",
    "## Data retention",
    "",
    `- Voiceover links, notes and reference files are deleted ${CONTENT_DELETE_HOURS} hours after delivery.`,
    `- The finished video stays available for ${VIDEO_KEEP_DAYS} days, then it is deleted.`,
    "",
    "## Main pages",
    "",
    `- [Home](${SITE.url}/)`,
    `- [Our work](${absUrl("/work")})`,
    `- [How it works](${absUrl("/how-it-works")})`,
    `- [Pricing](${absUrl("/pricing")})`,
    `- [How credits work](${absUrl("/credits")})`,
    `- [About](${absUrl("/about")})`,
    `- [Contact](${absUrl("/contact")})`,
    `- [Refund requests](${absUrl("/refund")})`,
    "",
    "## Services",
    "",
    ...SERVICES.map((s) => `- [${s.name}](${absUrl(`/services/${s.slug}`)}): ${s.what}`),
    "",
    "## Niches",
    "",
    ...NICHES.map((n) => `- [${n.name}](${absUrl(`/niches/${n.slug}`)})`),
    "",
    `Each service and niche is also combined on its own page, listed at ${absUrl("/make")}.`,
    "",
    "## Policies",
    "",
    ...LEGAL.map((d) => `- [${d.title}](${absUrl(`/legal/${d.slug}`)})`),
    "",
    "## Contact",
    "",
    `- Email: ${SITE.contactEmail}`,
    `- Site: ${SITE.url}`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
