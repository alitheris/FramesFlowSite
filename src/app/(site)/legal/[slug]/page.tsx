import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Crumbs, JsonLd } from "@/components/site/Bits";
import { LEGAL, LEGAL_BY_SLUG } from "@/content/legal";
import { SITE } from "@/lib/config";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return LEGAL.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = LEGAL_BY_SLUG[slug];
  if (!doc) return {};
  return pageMeta({ title: doc.title, description: doc.description, path: `/legal/${doc.slug}` });
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = LEGAL_BY_SLUG[slug];
  if (!doc) notFound();
  return (
    <section className="sec-tight">
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Legal", path: "/legal/terms" },
          { name: doc.title, path: `/legal/${doc.slug}` },
        ])}
      />
      <div className="wrap">
        <div className="legal-grid">
          <nav className="legal-nav" aria-label="Legal pages">
            {LEGAL.map((d) => (
              <Link key={d.slug} href={`/legal/${d.slug}`} aria-current={d.slug === doc.slug ? "page" : undefined}>
                {d.nav}
              </Link>
            ))}
            <Link href="/refund">Request a refund</Link>
          </nav>
          <article>
            <Crumbs items={[{ name: "Home", href: "/" }, { name: "Legal", href: "/legal/terms" }, { name: doc.title }]} />
            <h1 style={{ maxWidth: "20ch" }}>{doc.title}</h1>
            <p className="hint num" style={{ marginTop: 10 }}>
              Last updated {SITE.updated}
            </p>
            <div className="prose-ff" style={{ marginTop: 20 }}>
              {doc.intro}
            </div>
            <nav className="toc" aria-label="On this page">
              <ol>
                {doc.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.h}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="prose-ff">
              {doc.sections.map((s, i) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                  <h2 id={`${s.id}-h`}>
                    {i + 1}. {s.h}
                  </h2>
                  <div className="prose-ff" style={{ marginTop: 10 }}>
                    {s.body}
                  </div>
                </section>
              ))}
            </div>
            <p className="hint" style={{ marginTop: 40, maxWidth: "62ch" }}>
              Questions about this page: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
