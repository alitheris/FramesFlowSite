import Link from "next/link";
import type { ReactNode } from "react";
import { deliveryHours } from "@/lib/plans";

export interface FaqItem {
  q: string;
  /** Plain text used for FAQ structured data. */
  text: string;
  a: ReactNode;
}

const h2d = deliveryHours({ anim2d: 100 });
const h3d = deliveryHours({ anim3d: 100 });

export const HOME_FAQ: FaqItem[] = [
  {
    q: "How fast will my video be delivered?",
    text: `Clip and stock videos are delivered within 6 hours of your order. Videos made mostly of 2D animation take up to ${h2d} hours and mostly 3D take up to ${h3d} hours. The exact window shows before you submit and a live countdown runs on your order page.`,
    a: (
      <p>
        Clip and stock videos are delivered within 6 hours of your order. Videos made mostly of 2D animation take up to {h2d} hours and mostly 3D take up to {h3d} hours. The exact window shows before you submit, and a live countdown runs on your order page.
      </p>
    ),
  },
  {
    q: "Is my video AI slop, or does a person check it?",
    text: "No AI slop. A person checks and reviews every video before it is delivered. We do not send raw AI output.",
    a: <p>No AI slop. A person checks and reviews every video before it is delivered. We do not send raw AI output.</p>,
  },
  {
    q: "What do I need to send?",
    text: "A topic, the finished length and a link to your voiceover. You can add a reference video, notes, brand colours and a mix of clips, stock and animation. A script link is optional. If you have no voiceover yet, make one with our partner KukuLabs at kukulabs.online.",
    a: (
      <p>
        A topic, the finished length and a link to your voiceover. You can add a reference video, notes, brand colours and the mix of clips, stock and animation you want. A script link is optional. If you have no voiceover yet, make one with our partner <Link href="/partners/kukulabs">KukuLabs</Link>.
      </p>
    ),
  },
  {
    q: "What is a credit?",
    text: "A credit pays for about one minute of finished video in the clip style. Stock footage costs 0.75 credits per minute, clips 1, 2D animation 1.5 and 3D animation 2. Mixed videos are priced by the exact seconds of each style and the total rounds down.",
    a: (
      <p>
        A credit pays for about one minute of finished video in the clip style. Stock footage costs 0.75 credits per minute, clips 1, 2D animation 1.5 and 3D animation 2. Mixed videos are priced by the exact seconds of each style, and the total rounds down. See{" "}
        <Link href="/credits">how credits are deducted</Link> for worked examples.
      </p>
    ),
  },
  {
    q: "Can I order more than one video at a time?",
    text: "Standard plans make 1 video at a time. Creator Ultra makes 2 videos at the same time and lets you choose your credits from 100 to 4,000.",
    a: (
      <p>
        Standard plans make 1 video at a time. <Link href="/pricing#ultra">Creator Ultra</Link> runs 2 videos at once and lets you choose your credits from 100 to 4,000.
      </p>
    ),
  },
  {
    q: "What if I want changes?",
    text: "Every paid plan includes revisions. Basic includes 1 a month, Basic Plus 3, Basic Pro 8, Creator 15 and Creator Pro 30. Creator Ultra includes 1 revision per video. Revisions do not cost credits.",
    a: (
      <p>
        Every paid plan includes revisions. Basic includes 1 a month, Basic Plus 3, Basic Pro 8, Creator 15 and Creator Pro 30. Creator Ultra includes 1 revision per video. Revisions do not cost credits.
      </p>
    ),
  },
  {
    q: "How long do you keep my files?",
    text: "Your voiceover link, notes, reference files and any script link are deleted 2 hours after your video is delivered. The finished video stays on our server for 6 days, then it is permanently deleted. Download it before then.",
    a: (
      <p>
        Your voiceover link, notes, reference files and any script link are deleted 2 hours after your video is delivered. The finished video stays on our server for 6 days, then it is permanently deleted. Download it before then. Details are on the{" "}
        <Link href="/legal/data-retention">data retention page</Link>.
      </p>
    ),
  },
  {
    q: "Do you write scripts or record voiceovers?",
    text: "No. You send the finished voiceover. We do not write scripts or record narration. Our official partner KukuLabs makes AI voiceovers if you need one.",
    a: (
      <p>
        No. You send the finished voiceover. We do not write scripts or record narration. If you need a voiceover, our official partner <Link href="/partners/kukulabs">KukuLabs</Link> makes AI voiceovers.
      </p>
    ),
  },
  {
    q: "Can I get a refund?",
    text: "Yes, if you qualify. Unused credits can be refunded within 7 days of purchase. Delivered videos are covered when we miss the delivery window without an agreed extension. Send a request on the refund page and a person reviews it.",
    a: (
      <p>
        Yes, if you qualify. Unused credits can be refunded within 7 days of purchase, and delivered videos are covered when we miss the delivery window without an agreed extension. Send a request on the <Link href="/refund">refund page</Link> and a person reviews it. Read the{" "}
        <Link href="/legal/refund-policy">refund policy</Link> first.
      </p>
    ),
  },
];
