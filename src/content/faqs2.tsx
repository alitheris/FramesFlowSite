import Link from "next/link";
import type { FaqItem } from "./faqs";
import { deliveryHours } from "@/lib/plans";

export const PRICING_FAQ: FaqItem[] = [
  {
    q: "How much does FramesFlow cost?",
    text: "Plans start at $25 for 15 credits. Basic Plus is $79 for 55 credits, Basic Pro $199 for 155, Creator $599 for 500 and Creator Pro $1,899 for 2,000. Creator Ultra lets you choose 100 to 4,000 credits in steps of 100 at a rate that falls as you buy more.",
    a: (
      <p>
        Plans start at $25 for 15 credits. Basic Plus is $79 for 55 credits, Basic Pro $199 for 155, Creator $599 for 500 and Creator Pro $1,899 for 2,000. Creator Ultra lets you choose 100 to 4,000 credits in steps of 100 at a rate that falls as you buy more.
      </p>
    ),
  },
  {
    q: "Is it a subscription?",
    text: "No. Each plan is a one-time purchase of credits. Nothing renews on its own. Your plan tier, concurrent video limit and revision allowance stay active for 30 days after purchase.",
    a: (
      <p>
        No. Each plan is a one-time purchase of credits, and nothing renews on its own. Your plan tier, concurrent video limit and revision allowance stay active for 30 days after purchase.
      </p>
    ),
  },
  {
    q: "How many videos is a plan?",
    text: "The video counts on the pricing page assume about 8 minutes of mixed style per video. Basic is 2+ videos, Basic Plus 7+, Basic Pro 20+, Creator 50+ and Creator Pro 200+. Your real count depends on length and style.",
    a: (
      <p>
        The video counts assume about 8 minutes of mixed style per video. Basic is 2+ videos, Basic Plus 7+, Basic Pro 20+, Creator 50+ and Creator Pro 200+. Your real count depends on length and style, so check the <Link href="/credits">credit calculator</Link>.
      </p>
    ),
  },
  {
    q: "Why does 3D take longer than stock?",
    text: `3D scenes are built from scratch, so they take longer than cutting stock footage or clips. The delivery window grows with the share of animation: about ${deliveryHours({ anim2d: 100 })} hours for all 2D and about ${deliveryHours({ anim3d: 100 })} hours for all 3D. Clip and stock videos stay at 6 hours.`,
    a: (
      <p>
        3D scenes are built from scratch, so they take longer than cutting stock footage or clips. The delivery window grows with the share of animation: about {deliveryHours({ anim2d: 100 })} hours for all 2D and about {deliveryHours({ anim3d: 100 })} hours for all 3D. Clip and stock videos stay at 6 hours.
      </p>
    ),
  },
  {
    q: "How do coupon codes work?",
    text: "Type a code in the coupon box on the pricing page. Percent and fixed discounts apply to the plans the code covers. A free sample code adds 1 credit, enough for 1 minute of sample video, when you redeem it from your dashboard.",
    a: (
      <p>
        Type a code in the coupon box above the plans. Percent and fixed discounts apply to the plans the code covers. A free sample code adds 1 credit, enough for 1 minute of sample video, when you redeem it from your dashboard.
      </p>
    ),
  },
  {
    q: "What does Creator Ultra add?",
    text: "Creator Ultra runs 2 videos at the same time and lets you pick the exact number of credits. It includes 1 revision per video. Under 500 credits the rate is a little above the Creator rate, from 500 to 2,000 it is below Creator and above Creator Pro, and above 2,000 it is below Creator Pro.",
    a: (
      <p>
        Creator Ultra runs 2 videos at the same time and lets you pick the exact number of credits. It includes 1 revision per video. Under 500 credits the rate is a little above the Creator rate. From 500 to 2,000 it is below Creator and above Creator Pro. Above 2,000 it is below Creator Pro.
      </p>
    ),
  },
];

export const CREDITS_FAQ: FaqItem[] = [
  {
    q: "How many credits does one minute of video cost?",
    text: "Stock footage costs 0.75 credits per minute. YouTube and web clips cost 1 credit per minute. 2D animation costs 1.5 and 3D animation costs 2.",
    a: <p>Stock footage costs 0.75 credits per minute. YouTube and web clips cost 1 credit per minute. 2D animation costs 1.5 and 3D animation costs 2.</p>,
  },
  {
    q: "How is a mixed video priced?",
    text: "Each style is priced by its exact seconds in the finished video. We add the parts together and round the total down. A 10 minute video that is 10% 2D, 30% 3D, 50% clips and 10% stock uses 13.25 credits, so 13 are deducted.",
    a: (
      <p>
        Each style is priced by its exact seconds in the finished video. We add the parts together and round the total down. A 10 minute video that is 10% 2D, 30% 3D, 50% clips and 10% stock uses 13.25 credits, so 13 are deducted.
      </p>
    ),
  },
  {
    q: "When are credits deducted?",
    text: "When you submit an order, the estimated credits are held on your account. After delivery we settle the final amount from the real length and mix of the finished video and release any difference. If an order is cancelled before delivery the hold is released in full.",
    a: (
      <p>
        When you submit an order, the estimated credits are held on your account. After delivery we settle the final amount from the real length and mix of the finished video and release any difference. If an order is cancelled before delivery the hold is released in full.
      </p>
    ),
  },
  {
    q: "Do revisions cost credits?",
    text: "No. Revisions come from your plan allowance. They do not use credits.",
    a: <p>No. Revisions come from your plan allowance. They do not use credits. See <Link href="/pricing#compare">the plan comparison</Link> for the allowance on each plan.</p>,
  },
  {
    q: "Can I earn free credits?",
    text: "Yes. The Reel Runner game on the order page awards 1 credit at 5,000 points, another at 10,000 and so on, up to a daily limit. Free sample coupons also add 1 credit.",
    a: (
      <p>
        Yes. The Reel Runner game on the order page awards 1 credit at 5,000 points, another at 10,000 and so on, up to a daily limit. Free sample coupons also add 1 credit. Read how it works on the <Link href="/free-credits">free credits page</Link>.
      </p>
    ),
  },
];
