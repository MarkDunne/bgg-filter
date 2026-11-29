import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MECHANIC_PAGES, findLandingPage } from "@/lib/seo-pages";
import { SITE_URL } from "@/lib/site";
import { ExplorerPageLayout } from "@/components/landing-page";

export function generateStaticParams() {
  return MECHANIC_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = findLandingPage("mechanic", slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `${SITE_URL}${page.path}` },
    openGraph: {
      title: page.title,
      description: page.description,
      url: `${SITE_URL}${page.path}`,
    },
  };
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
      subtitle={page.intro}
      initialFilters={page.initialFilters}
      pageName={`mechanic_${page.slug}`}
      breadcrumbLabel={page.label}
      canonicalPath={page.path}
    />
  );
}
