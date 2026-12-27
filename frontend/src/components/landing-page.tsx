import { Filters } from "@/types/game";
import { ALL_GAMES, RATING_BOUNDS, MAX_GOLDILOCKS_RANK } from "@/lib/games";
import { createDefaultFilters, filterGames } from "@/lib/filter-games";
import { SITE_URL } from "@/lib/site";
import { FilteredLinkScript } from "./filtered-link-script";
import { GameExplorer } from "./game-explorer";
import { PageHeader } from "./page-header";
import { PageIntro } from "./page-intro";
import { SeeAlso } from "./see-also";
import { SeoFooter } from "./seo-footer";

interface ExplorerPageLayoutProps {
  h1: string;
  subtitle: string;
  /** Shown in full under the opening, which phones cut to two lines. */
  introLink?: React.ReactNode;
  initialFilters?: Partial<Filters>;
  pageName?: string;
  breadcrumbLabel?: string;
  canonicalPath?: string;
  includeFaqSchema?: boolean;
}

export function ExplorerPageLayout({
  h1,
  subtitle,
  introLink,
  initialFilters,
  pageName = "home",
  breadcrumbLabel,
  canonicalPath = "/",
  includeFaqSchema = false,
}: ExplorerPageLayoutProps) {
  // Compute top 15 matching games server-side for ItemList structured data
  const mergedDefaults: Filters = {
    ...createDefaultFilters(RATING_BOUNDS),
    ...initialFilters,
  };
  const topGames = filterGames(
    ALL_GAMES,
    mergedDefaults,
    MAX_GOLDILOCKS_RANK,
    Boolean(initialFilters)
  ).slice(0, 15);

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: h1,
    url: `${SITE_URL}${canonicalPath === "/" ? "" : canonicalPath}`,
    numberOfItems: topGames.length,
    itemListElement: topGames.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: game.name,
      url: game.link,
    })),
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />

      <div className="container mx-auto px-3.5 sm:px-6 py-5 sm:py-8 max-w-[1480px]">
        <PageHeader h1={h1} breadcrumbLabel={breadcrumbLabel}>
          <PageIntro text={subtitle} />
          {introLink}
          <SeeAlso path={canonicalPath} />
        </PageHeader>

        <main role="main">
          <FilteredLinkScript />
          <GameExplorer initialFilters={initialFilters} pageName={pageName} pageTitle={h1} />
        </main>

        <SeoFooter includeFaqSchema={includeFaqSchema} isListPage={Boolean(initialFilters)} />
      </div>
    </div>
  );
}
