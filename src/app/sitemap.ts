import type { MetadataRoute } from "next";
import { LEGAL } from "@/content/legal";
import { RESULTS } from "@/content/results";
import { NICHES, SERVICES, allComboSlugs } from "@/content/seo";
import { SITE, absUrl } from "@/lib/config";

type Freq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

/** Every public page. Private pages (dashboard, orders, checkout, login) and the admin site are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(SITE.updatedIso);
  const entry = (path: string, priority: number, changeFrequency: Freq) => ({ url: absUrl(path), lastModified, changeFrequency, priority });

  const core: MetadataRoute.Sitemap = [
    entry("/", 1, "weekly"),
    entry("/pricing", 0.9, "monthly"),
    entry("/work", 0.8, "weekly"),
    entry("/how-it-works", 0.8, "monthly"),
    entry("/credits", 0.7, "monthly"),
    entry("/free-sample", 0.7, "monthly"),
    entry("/free-credits", 0.6, "monthly"),
    entry("/about", 0.5, "yearly"),
    entry("/contact", 0.5, "yearly"),
    entry("/refund", 0.4, "yearly"),
    entry("/partners/kukulabs", 0.4, "yearly"),
    entry("/services", 0.8, "monthly"),
    entry("/niches", 0.7, "monthly"),
    entry("/make", 0.7, "monthly"),
    entry("/legal", 0.3, "yearly"),
  ];
  // The results page stays out of the sitemap until real results are published (it is noindex until then).
  if (RESULTS.length > 0) core.push(entry("/results", 0.8, "monthly"));

  return [
    ...core,
    ...SERVICES.map((s) => entry(`/services/${s.slug}`, 0.7, "monthly")),
    ...NICHES.map((n) => entry(`/niches/${n.slug}`, 0.6, "monthly")),
    ...allComboSlugs().map((slug) => entry(`/make/${slug}`, 0.5, "monthly")),
    ...LEGAL.map((d) => entry(`/legal/${d.slug}`, 0.3, "yearly")),
  ];
}
