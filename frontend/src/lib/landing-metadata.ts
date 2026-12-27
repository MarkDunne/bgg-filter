import type { Metadata, ResolvingMetadata } from "next";
import { findLandingPage, type LandingPageConfig } from "./seo-pages";
import { SITE_URL } from "./site";

/**
 * Metadata for one landing page. Next.js replaces a parent's `openGraph` object
 * rather than merging it, so the root layout's picture, site name, type and
 * locale are carried over here. The Twitter tags are filled in from Open Graph.
 */
export async function landingPageMetadata(
  group: LandingPageConfig["group"],
  slug: string,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const page = findLandingPage(group, slug);
  if (!page) return {};

  const { title, description } = page;
  const url = `${SITE_URL}${page.path}`;
  const inherited = (await parent).openGraph;

  return {
    // Adding the site name would make most titles too long for search results.
    // The player-count pages keep it until their titles are rewritten.
    title: group === "players" ? title : { absolute: title },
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
