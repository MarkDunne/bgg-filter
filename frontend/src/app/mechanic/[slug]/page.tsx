import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { MECHANIC_PAGES, findLandingPage } from "@/lib/seo-pages";
import { landingPageMetadata } from "@/lib/landing-metadata";
import { ExplorerPageLayout } from "@/components/landing-page";

export function generateStaticParams() {
  return MECHANIC_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  return landingPageMetadata("mechanic", slug, parent);
}

export default async function MechanicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = findLandingPage("mechanic", slug);
  if (!page) notFound();

  return (
    <ExplorerPageLayout
      h1={page.h1}
      picks={page.picks}
      subtitle={page.intro}
      initialFilters={page.initialFilters}
      pageName={`mechanic_${page.slug}`}
      breadcrumbLabel={page.label}
      canonicalPath={page.path}
      guide={page.guide}
    />
  );
}
