import type { Metadata } from "next";
import { SITE, absUrl } from "./config";
import { FIXED_PLANS, PLANS, ULTRA_MAX, ULTRA_MIN, ultraPrice } from "./plans";

export function pageMeta(opts: { title: string; description: string; path: string; image?: string; noindex?: boolean; type?: "website" | "article"; absolute?: boolean }): Metadata {
  const url = absUrl(opts.path);
  return {
    title: opts.absolute ? { absolute: opts.title } : opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: opts.type ?? "website",
      url,
      title: opts.title,
      description: opts.description,
      siteName: SITE.name,
      images: [{ url: opts.image ?? "/opengraph-image", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: opts.title, description: opts.description },
  };
}

export const ORG_ID = `${SITE.url}/#organization`;
export const SITE_ID = `${SITE.url}/#website`;

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE.name,
    url: SITE.url,
    logo: { "@type": "ImageObject", url: absUrl("/icon-512.png"), width: 512, height: 512 },
    image: absUrl("/opengraph-image"),
    email: SITE.contactEmail,
    description: SITE.description,
    parentOrganization: { "@type": "Organization", name: SITE.parent },
    contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", email: SITE.contactEmail, availableLanguage: ["English"] }],
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE.url,
    name: SITE.name,
    description: SITE.description,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}

export function faqLd(faqs: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** Offers for every plan. Prices come from plans.ts. */
export function offersLd() {
  const offers = FIXED_PLANS.map((p) => ({
    "@type": "Offer",
    name: `${p.name}: ${p.credits} credits`,
    description: `${p.credits} video credits. ${p.concurrent} video at a time. Delivery within 6 hours.`,
    price: String(p.priceUsd),
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
    url: absUrl("/pricing"),
  }));
  const ultra = PLANS.find((p) => p.id === "ultra");
  offers.push({
    "@type": "Offer",
    name: `${ultra?.name}: ${ULTRA_MIN} to ${ULTRA_MAX} credits, 2 videos at once`,
    description: `Choose credits in steps of 100. From $${ultraPrice(ULTRA_MIN)} for ${ULTRA_MIN} credits.`,
    price: String(ultraPrice(ULTRA_MIN)),
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
    url: absUrl("/pricing"),
  } as (typeof offers)[number]);
  return offers;
}

export function serviceLd(opts: { name: string; description: string; path: string; serviceType?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": absUrl(opts.path) + "#service",
    name: opts.name,
    description: opts.description,
    serviceType: opts.serviceType ?? "Video production",
    provider: { "@id": ORG_ID },
    areaServed: "Worldwide",
    url: absUrl(opts.path),
    offers: offersLd(),
  };
}

export function homeLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationLd(),
      websiteLd(),
      {
        "@type": "ProfessionalService",
        "@id": `${SITE.url}/#service`,
        name: `${SITE.name} video production`,
        description: SITE.description,
        url: SITE.url,
        provider: { "@id": ORG_ID },
        areaServed: "Worldwide",
        priceRange: "$25 to $3,120",
        hasOfferCatalog: { "@type": "OfferCatalog", name: "FramesFlow credit plans", itemListElement: offersLd() },
      },
    ],
  };
}
