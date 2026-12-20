/**
 * Real YouTube Analytics screenshots, added by the site owner.
 *
 * How to add one:
 *  1. Put the image in public/results/ (for example public/results/channel-a.png).
 *  2. Add an entry below. Describe only what the screenshot actually shows.
 *
 * Nothing here is invented. While this list is empty the home page hides the results section and
 * the /results page tells visitors results are being added.
 */
export interface ResultItem {
  id: string;
  /** Path under /public, for example /results/channel-a.png */
  image: string;
  width: number;
  height: number;
  channelType: string; // "History documentary channel"
  headline: string; // "412K views in 28 days"
  detail: string; // one factual sentence about the period and metric shown
  period: string; // "Nov 2026"
  alt: string; // describe the screenshot for screen readers
}

export const RESULTS: ResultItem[] = [];
