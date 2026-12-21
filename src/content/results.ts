/**
 * Real YouTube Studio screenshots, added by the site owner.
 *
 * How to add one:
 *  1. Put the image in public/results/ (a cropped WebP or PNG works best).
 *  2. Add an entry below. Describe only what the screenshot actually shows: the figures you can read
 *     in it and the period it covers.
 *
 * Nothing here is invented. While this list is empty the home page hides the results section and
 * the /results page tells visitors results are being added.
 */
export interface ResultItem {
  id: string;
  /** Path under /public, for example /results/retention-1.webp */
  image: string;
  width: number;
  height: number;
  /** What kind of report the screenshot is, for example "Audience retention". */
  kind: string;
  headline: string; // "1.3M impressions at a 4.8% click-through rate"
  detail: string; // factual sentence that repeats only figures visible in the screenshot
  period: string; // "Since published"
  alt: string; // describe the screenshot for screen readers
}

export const RESULTS: ResultItem[] = [
  {
    id: "reach-18m",
    image: "/results/reach-2.webp",
    width: 1598,
    height: 684,
    kind: "Reach and engagement",
    headline: "1.3M impressions at a 4.8% click-through rate",
    detail: "82% of views came from browse features and 12% from suggested videos. Average view duration was 7:50 (41%) on an 18:50 video.",
    period: "Since published",
    alt: "YouTube Studio reach and engagement cards. Browse features 82%, suggested videos 12%, other 4%. Impressions 1.3M, click-through rate 4.8%. Average view duration 7:50 (41%) on an 18:50 video. Likes vs dislikes 96.7%.",
  },
  {
    id: "reach-8m",
    image: "/results/reach-1.webp",
    width: 1447,
    height: 617,
    kind: "Reach and engagement",
    headline: "557.3K impressions at a 4.5% click-through rate",
    detail: "95% of views came from browse features. Average view duration was 3:17 (40%) on an 8:02 video.",
    period: "Since published",
    alt: "YouTube Studio reach and engagement cards. Browse features 95%, suggested videos 2%, other 1%. Impressions 557.3K, click-through rate 4.5%. Average view duration 3:17 (40%) on an 8:02 video. Likes vs dislikes 96.5%.",
  },
  {
    id: "retention-22m",
    image: "/results/retention-1.webp",
    width: 1432,
    height: 860,
    kind: "Audience retention",
    headline: "49% of the video watched on average",
    detail: "Average view duration was 11:08 on a 22:21 video, and 79.2% of viewers were still watching at 00:30.",
    period: "Since published",
    alt: "YouTube Studio key moments for audience retention. Average view duration 11:08, average percentage viewed 49%. 79.2% still watching at 00:30. The retention graph runs to 22:21.",
  },
  {
    id: "retention-20m",
    image: "/results/retention-2.webp",
    width: 1432,
    height: 860,
    kind: "Audience retention",
    headline: "47% of the video watched on average",
    detail: "Average view duration was 9:36 on a 20:03 video, and 79.2% of viewers were still watching at 00:30.",
    period: "Since published",
    alt: "YouTube Studio key moments for audience retention. Average view duration 9:36, average percentage viewed 47%. 79.2% still watching at 00:30. The retention graph runs to 20:03.",
  },
];
