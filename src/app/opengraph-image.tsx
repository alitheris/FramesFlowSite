import { ImageResponse } from "next/og";
import { SITE } from "@/lib/config";

export const alt = "FramesFlow: faceless YouTube videos from your voiceover, delivered in 6 hours";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Flat brand colours only: Evergreen ground, Lime Cream mark, White type.
const EVERGREEN = "#17200e";
const LIME = "#d8f36a";
const WHITE = "#fdfdfd";
const ALABASTER = "#dedede";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: EVERGREEN, padding: "72px 80px" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <svg width="76" height="76" viewBox="0 0 40 40">
            <rect width="40" height="40" rx="9" fill={LIME} />
            <path d="M8 30V16C8 9 12 7 18 7H21V13H18C15 13 14 14 14 17V30H8ZM6 17H19V22H6Z" fill="#16200c" />
            <path d="M21 33V19C21 12 25 10 31 10H34V16H31C28 16 27 17 27 20V33H21ZM19 20H32V25H19Z" fill="#16200c" />
          </svg>
          <div style={{ display: "flex", marginLeft: 22, fontSize: 44, fontWeight: 700, color: WHITE }}>{SITE.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 700, color: WHITE, lineHeight: 1.08, maxWidth: 980 }}>Send a voiceover. Get a finished YouTube video in 6 hours.</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 32, color: ALABASTER }}>Every video is checked by a person. Plans from $25.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, color: LIME }}>
          <div style={{ display: "flex" }}>{SITE.domain}</div>
          <div style={{ display: "flex", color: ALABASTER }}>A project of {SITE.parent}</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
