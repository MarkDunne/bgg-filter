import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { findLandingPage, type LandingPageConfig } from "./seo-pages";
import { SITE_URL } from "./site";

/** Metadata for one landing page. */
export async function landingPageMetadata(
  group: LandingPageConfig["group"],
  slug: string,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const page = findLandingPage(group, slug);
  if (!page) notFound(); // Otherwise the "not found" page would get the layout's metadata, the home page's
  return listPageMetadata(page, parent);
}

/**
 * Metadata for any page with a list. Next.js replaces a parent's `openGraph` object
 * rather than merging it, so the root layout's picture, site name, type and
 * locale are carried over here. The Twitter tags are filled in from Open Graph.
 */
export async function listPageMetadata(
  { title, description, path }: Pick<LandingPageConfig, "title" | "description" | "path">,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const url = `${SITE_URL}${path}`;
  const inherited = (await parent).openGraph;

  return {
    // Adding the site name would make most titles too long for search results.
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: inherited?.siteName,
      locale: inherited?.locale,
      images: inherited?.images,
      title,
      description,
      url,
    },
  };
}
