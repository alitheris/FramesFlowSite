/**
 * The work shown on the home page and the /work page.
 *
 * These are placeholders copied from the sample site you gave me. They are not your videos.
 * Replace each youtubeId with a video from your own channel before you launch.
 * The id is the 11 characters after watch?v= in the YouTube link.
 */
export interface WorkItem {
  id: string;
  youtubeId: string;
  title: string;
  /** Short plain description shown on the card. Keep it factual. */
  blurb: string;
}

export const WORK: WorkItem[] = [
  { id: "sample-1", youtubeId: "EKZZoaqqB70", title: "Work sample 1", blurb: "Long-form sample" },
  { id: "sample-2", youtubeId: "YnASDGOMvFo", title: "Work sample 2", blurb: "Long-form sample" },
  { id: "sample-3", youtubeId: "bC3HiNAwteU", title: "Work sample 3", blurb: "Long-form sample" },
  { id: "sample-4", youtubeId: "yL_CFdtgruA", title: "Work sample 4", blurb: "Long-form sample" },
];
