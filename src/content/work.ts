/**
 * The work shown on the home page and the /work page.
 *
 * Every entry is a public video on the FramesFlow YouTube channel. To add one, copy a line, paste the
 * 11 characters after watch?v= (or after youtu.be/) into youtubeId, and say which style it is.
 * The first entry is the one the delivery preview on the home page uses.
 */
export interface WorkItem {
  id: string;
  youtubeId: string;
  title: string;
  /** The style of the video, shown under the title on the cards. */
  blurb: string;
}

export const WORK: WorkItem[] = [
  { id: "clipping-cashcow", youtubeId: "rPxUSELg3p0", title: "CashCow clipping content", blurb: "Clips" },
  { id: "animation-2d", youtubeId: "xEIrl7QubD4", title: "2D animated video", blurb: "2D animation" },
  { id: "mixed-style", youtubeId: "cYhhIt-93-U", title: "Mixed style video", blurb: "Mixed styles" },
  { id: "clips-motion-graphics", youtubeId: "ZRp8OdLcDME", title: "YouTube clipping with motion graphics", blurb: "Clips and motion graphics" },
  { id: "news-style", youtubeId: "4QMZSOjA34k", title: "News style video", blurb: "News format" },
  { id: "low-poly-2d", youtubeId: "NfxB0hWXyv0", title: "Low poly 2D animation", blurb: "2D animation" },
  { id: "animation-3d", youtubeId: "6VyNIX2_Qtc", title: "3D animated video", blurb: "3D animation" },
];
