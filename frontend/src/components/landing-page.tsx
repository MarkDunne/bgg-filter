import Link from "next/link";
import { Filters } from "@/types/game";
import {
  ALL_GAMES,
  RATING_BOUNDS,
  MAX_GOLDILOCKS_RANK,
  DATASET_META,
  formatUpdatedDate,
} from "@/lib/games";
import { createDefaultFilters, filterGames } from "@/lib/filter-games";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import { FilteredLinkScript } from "./filtered-link-script";
import { GameExplorer } from "./game-explorer";
import { PageIntro } from "./page-intro";
import { SeoFooter } from "./seo-footer";
import { ChevronRight } from "lucide-react";

interface ExplorerPageLayoutProps {
  h1: string;
  subtitle: string;
  initialFilters?: Partial<Filters>;
  pageName?: string;
  breadcrumbLabel?: string;
  canonicalPath?: string;
  includeFaqSchema?: boolean;
}

export function ExplorerPageLayout({
  h1,
  subtitle,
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
        {/* Top bar */}
        <header className="mb-3.5 sm:mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Link
                href="/"
                className="font-display font-semibold text-sm text-foreground hover:text-primary transition-colors"
              >
                {SITE_NAME}
              </Link>
              {breadcrumbLabel && (
                // A phone has no room for it beside the logo, and the heading says the same
                <span className="hidden sm:flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="text-foreground/80 font-medium">{breadcrumbLabel}</span>
                </span>
              )}
            </div>

            <div className="contents sm:flex items-center gap-x-4">
              <div className="order-last w-full sm:order-none sm:w-auto text-xs text-muted-foreground tabular-nums">
                Top {DATASET_META.gameCount.toLocaleString()} BGG games · Updated{" "}
                <time dateTime={DATASET_META.sourceDate}>
                  {formatUpdatedDate(DATASET_META.sourceDate)}
                </time>
              </div>
              <a
                href="https://boardgamegeek.com"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0"
              >
                {/* BoardGameGeek's own logo file, unaltered. Its terms require the text to stay legible. */}
                <img src="/powered-by-bgg.svg" alt="Powered by BGG" width={162} height={36} className="h-9 w-auto" />
              </a>
            </div>
          </div>

          <div className="max-w-3xl space-y-1.5">
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
              {h1}
            </h1>
            <PageIntro text={subtitle} />
          </div>
        </header>

        <main role="main">
          <FilteredLinkScript />
          <GameExplorer initialFilters={initialFilters} pageName={pageName} pageTitle={h1} />
        </main>

        <SeoFooter includeFaqSchema={includeFaqSchema} isListPage={Boolean(initialFilters)} />
      </div>
    </div>
  );
}
