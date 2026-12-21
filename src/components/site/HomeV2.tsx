"use client";

import Link from "next/link";
import { ArrowRight, ArrowUp, Check, Play, UserCheck } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { CustomPlayer } from "../CustomPlayer";
import { ButtonLink, Modal } from "../ui";
import { ChatPreview } from "./HomeParts";
import { useMagnetCards } from "./useMagnetCards";
import { deliveryHours, quoteCredits } from "@/lib/plans";
import type { WorkItem } from "@/content/work";

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/* Slots on the thumbnail wall for 1 to 5 cards per side, chosen so a short list still looks spaced on purpose. */
const SLOTS: Record<number, number[]> = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };

/* ------------------------------------------------------------------ Hero */

export function Hero2({ items }: { items: WorkItem[] }) {
  const [open, setOpen] = useState<WorkItem | null>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  useMagnetCards(wallRef, !open);
  const wall = items.slice(0, 10);
  const left = wall.filter((_, i) => i % 2 === 0);
  const right = wall.filter((_, i) => i % 2 === 1);

  const card = (it: WorkItem, side: "l" | "r", slot: number, n: number) => (
    <button key={it.id} type="button" className={`wc wc-${slot}`} data-side={side} data-magnet style={{ ["--d" as string]: `${350 + n * 110}ms` }} onClick={() => setOpen(it)} aria-label={`Play ${it.title}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(it.youtubeId)} alt="" loading={n === 0 ? "eager" : "lazy"} decoding="async" draggable={false} />
      <span className="wc-play" aria-hidden>
        <Play weight="fill" size={14} />
      </span>
    </button>
  );

  return (
    <section className="sec sec-ink hero2" aria-labelledby="hero-h">
      <div className="wrap hero2-center">
        <a className="proof-pill fade-up" href="#human">
          <UserCheck weight="fill" size={18} aria-hidden />
          <span>No AI slop. A person reviews every video.</span>
          <ArrowRight weight="bold" size={14} aria-hidden />
        </a>
        <h1 id="hero-h">
          <span className="line-mask" style={{ ["--i" as string]: 0 }}>
            <span>Send a voiceover.</span>
          </span>
          <span className="line-mask" style={{ ["--i" as string]: 1 }}>
            <span>
              Get a finished YouTube video in <em>6 hours</em>.
            </span>
          </span>
        </h1>
        <p className="lede fade-up" style={{ ["--d" as string]: "380ms" }}>
          FramesFlow edits your voiceover into a finished 16:9 video, with clips, stock, 2D and 3D animation. Plans start at $25 for 15 credits.
        </p>
        <div className="hero2-actions fade-up" style={{ ["--d" as string]: "460ms" }}>
          <ButtonLink href="/login?next=/order" magnetic>
            Start a video
          </ButtonLink>
          <ButtonLink href="#intro" variant="line">
            <span className="btn-ico">
              <Play weight="fill" size={14} aria-hidden /> Watch the intro
            </span>
          </ButtonLink>
        </div>

        <Link className="console fade-up" style={{ ["--d" as string]: "560ms" }} href="/login?next=/order" aria-label="Start a video in the order chat">
          <span className="console-chips" aria-hidden>
            <span>Title or topic</span>
            <span>Voiceover link</span>
            <span>Reference video</span>
            <span>Notes</span>
          </span>
          <span className="console-line">
            <span className="sr-only">I want to make a video</span>
            <span className="typed" aria-hidden>
              I want to make a video
            </span>
          </span>
          <span className="console-foot" aria-hidden>
            <span className="console-mix">
              <span data-k="clips">Clips</span>
              <span data-k="stock">Stock</span>
              <span data-k="anim">2D and 3D</span>
            </span>
            <span className="console-send">
              <ArrowUp weight="bold" size={18} />
            </span>
          </span>
        </Link>

        <dl className="hero2-facts fade-up" style={{ ["--d" as string]: "680ms" }}>
          <div>
            <dt className="sr-only">Delivery</dt>
            <dd>
              <b className="num">6 hours</b>
              <span>for clip and stock videos</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Price</dt>
            <dd>
              <b className="num">From $25</b>
              <span>15 credits, 2+ videos</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Quality</dt>
            <dd>
              <b>Every video</b>
              <span>checked by a person</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Parallel videos</dt>
            <dd>
              <b className="num">2 at once</b>
              <span>on Creator Ultra</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="hero2-wall" ref={wallRef}>
        {left.map((it, n) => card(it, "l", (SLOTS[Math.min(5, left.length)] ?? SLOTS[5])[n], n * 2))}
        {right.map((it, n) => card(it, "r", (SLOTS[Math.min(5, right.length)] ?? SLOTS[5])[n], n * 2 + 1))}
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? "Video"} wide>
        {open ? (
          <div className="frame" style={{ border: 0, padding: 0, background: "none" }}>
            <CustomPlayer youtubeId={open.youtubeId} title={open.title} controlsAlways />
          </div>
        ) : null}
      </Modal>
    </section>
  );
}

/* ------------------------------------------------------------------ Samples */

export function SampleStage({ items }: { items: WorkItem[] }) {
  const [id, setId] = useState(items[0].id);
  const cur = items.find((i) => i.id === id) ?? items[0];
  return (
    <div className="sstage">
      <div className="frame raise">
        <CustomPlayer youtubeId={cur.youtubeId} title={cur.title} />
      </div>
      <div className="sstage-side">
        <ul className="sstage-list" aria-label="Choose a sample">
          {items.map((it) => {
            const on = it.id === cur.id;
            return (
              <li key={it.id}>
                <button type="button" className="sstage-item" data-on={on} aria-pressed={on} onClick={() => setId(it.id)}>
                  <span className="sstage-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(it.youtubeId)} alt="" loading="lazy" decoding="async" draggable={false} />
                  </span>
                  <span className="sstage-txt">
                    <b>{it.title}</b>
                    <small>{it.blurb}</small>
                  </span>
                  <span className="sstage-check" aria-hidden>
                    <Check weight="bold" size={14} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ How it works */

const STEPS = [
  { n: "01", h: "Send your voiceover", p: "Press send on the first message. Then fill a short form: topic, finished length, your voiceover link and the mix of clips, stock and animation." },
  { n: "02", h: "We make it, a person reviews it", p: "Your 6 hour countdown starts when you submit. We find footage, animate what footage cannot show and edit to your narration. A person checks the result." },
  { n: "03", h: "Watch it and download it", p: "You get an email when it is ready. Watch it on your order page, download it, and use a revision if you want changes." },
];

function MockForm() {
  const mix = { clips: 70, stock: 30, anim2d: 0, anim3d: 0 };
  const q = quoteCredits(10, mix);
  const h = deliveryHours(mix);
  return (
    <div className="mock mock-paper">
      <div className="mock-head">
        <strong>Order form</strong>
        <span className="num">Step 1 of 3</span>
      </div>
      <div className="mock-bar">
        <span style={{ width: "33%" }} />
      </div>
      <div className="mf">
        <small>Title or topic</small>
        <div>The fall of Constantinople</div>
      </div>
      <div className="mf-row">
        <div className="mf">
          <small>Finished length</small>
          <div className="num">10 minutes</div>
        </div>
        <div className="mf">
          <small>Voiceover link</small>
          <div>drive.google.com/file/d/9a...</div>
        </div>
      </div>
      <div className="mf">
        <small>Footage mix</small>
        <div className="mix-bar">
          <span style={{ flex: 70 }} data-k="clips">
            Clips 70%
          </span>
          <span style={{ flex: 30 }} data-k="stock">
            Stock 30%
          </span>
        </div>
      </div>
      <div className="mf-receipt">
        <div>
          <small>Credits</small>
          <b className="num">{q.charged}</b>
        </div>
        <div>
          <small>Delivery window</small>
          <b className="num">{h} hours</b>
        </div>
      </div>
    </div>
  );
}

function MockDelivery({ item }: { item: WorkItem }) {
  return (
    <div className="mock">
      <div className="video-box">
        <div className="vb-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(item.youtubeId)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" decoding="async" />
        </div>
        <div className="vb-bar">
          <span className="vb-note">
            <UserCheck weight="fill" size={18} aria-hidden /> Reviewed by a person
          </span>
          <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="btn btn-lime btn-sm">
              <span className="btn-label">Open link</span>
            </span>
            <span className="btn btn-paper btn-sm">
              <span className="btn-label">Download video</span>
            </span>
          </span>
        </div>
      </div>
      <p className="mock-note">Source files are deleted 2 hours after delivery. The finished video stays on the site for 6 days.</p>
    </div>
  );
}

export function HowSteps({ item }: { item: WorkItem }) {
  const [i, setI] = useState(0);
  return (
    <div className="how2">
      <ol className="how2-list">
        {STEPS.map((s, n) => (
          <li key={s.n}>
            <button type="button" className="how2-step" data-on={n === i} aria-current={n === i ? "step" : undefined} onClick={() => setI(n)}>
              <span className="how2-tag num">Step {s.n}</span>
              <span className="how2-h">{s.h}</span>
              <span className="how2-p">{s.p}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="how2-stage">
        <div className="how2-mock" data-on={i === 0} aria-hidden="true" inert={i !== 0}>
          <MockForm />
        </div>
        <div className="how2-mock" data-on={i === 1} aria-hidden="true" inert={i !== 1}>
          <ChatPreview />
        </div>
        <div className="how2-mock" data-on={i === 2} aria-hidden="true" inert={i !== 2}>
          <MockDelivery item={item} />
        </div>
      </div>
    </div>
  );
}
