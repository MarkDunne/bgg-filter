import { Filters } from "@/types/game";
import { ALL_GAMES, RATING_BOUNDS, MAX_GOLDILOCKS_RANK } from "@/lib/games";
import { createDefaultFilters, filterGames } from "@/lib/filter-games";
import type { FinderPageGuide } from "@/lib/list-guides";
import { BEST_FOR_WEIGHT, type ListGuide } from "@/lib/question-pages";
import { SITE_URL } from "@/lib/site";
import { FinderFirst } from "./finder-first";
import { GameExplorer } from "./game-explorer";
import { GameTables, LINK_STYLE, ListSchemas, TextBlocks } from "./list-parts";
import { PageHeader } from "./page-header";
import { SeeAlso } from "./see-also";
import { SeoFooter } from "./seo-footer";

interface ExplorerPageLayoutProps {
  h1: string;
  subtitle: string;
  initialFilters?: Partial<Filters>;
  pageName?: string;
  breadcrumbLabel?: string;
  canonicalPath?: string;
  /** Tables and advice above the finder. */
  guide?: FinderPageGuide;
  /** A table below the finder. */
  tableBelow?: Pick<ListGuide, "howToRead" | "list">;
}

/** For pages without tables of their own: the first games that the finder lists. */
function FinderListSchema({
  h1,
  canonicalPath,
  initialFilters,
}: {
  h1: string;
  canonicalPath: string;
  initialFilters?: Partial<Filters>;
}) {
  const topGames = filterGames(
    ALL_GAMES,
    { ...createDefaultFilters(RATING_BOUNDS), ...initialFilters },
    MAX_GOLDILOCKS_RANK,
    Boolean(initialFilters)
  ).slice(0, 15);
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: h1,
    url: `${SITE_URL}${canonicalPath}`,
    numberOfItems: topGames.length,
    itemListElement: topGames.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: game.name,
      url: game.link,
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function ExplorerPageLayout({
  h1,
  subtitle,
  initialFilters,
  pageName = "home",
  breadcrumbLabel,
  canonicalPath = "/",
  guide,
  tableBelow,
}: ExplorerPageLayoutProps) {
  const list = (guide ?? tableBelow)?.list;

  return (
    <div className="min-h-screen">
      {list ? (
        <ListSchemas path={canonicalPath} name={h1} breadcrumbLabel={breadcrumbLabel} list={list} />
      ) : (
        <FinderListSchema h1={h1} canonicalPath={canonicalPath} initialFilters={initialFilters} />
      )}

      <div className="container mx-auto px-3.5 sm:px-6 py-5 sm:py-8 max-w-[1480px]">
        <PageHeader h1={h1} breadcrumbLabel={breadcrumbLabel}>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{subtitle}</p>
          <SeeAlso path={canonicalPath} />
        </PageHeader>

        <main role="main" className="flex flex-col gap-12">
          {guide && (
            <>
              <FinderFirst />
              <div className="max-w-5xl space-y-12 in-data-finder-first:order-last">
                <div className="space-y-6">
                  <GameTables
                    list={guide.list}
                    note={
                      <>
                        {guide.howToRead}{" "}
                        <a href="#finder" className={LINK_STYLE}>
                          Skip to search and filters
                        </a>
                      </>
                    }
                  />
                  <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    {BEST_FOR_WEIGHT}
                  </p>
                </div>
                <TextBlocks heading={guide.adviceHeading} blocks={guide.advice} />
                <TextBlocks heading="Questions people ask" blocks={guide.questions} />
              </div>
            </>
          )}

          <section id="finder" aria-label="Game finder" className="scroll-mt-4 space-y-4">
            {guide && (
              <div className="max-w-3xl space-y-1.5 in-data-finder-first:hidden">
                <h2 className="font-display text-2xl font-bold text-foreground">
                  {guide.finderHeading}
                </h2>
                <p className="leading-relaxed text-foreground/80">{guide.finderNote}</p>
              </div>
            )}
            <GameExplorer initialFilters={initialFilters} pageName={pageName} pageTitle={h1} />
          </section>

          {tableBelow && (
            <div className="max-w-5xl">
              <GameTables list={tableBelow.list} note={tableBelow.howToRead} />
            </div>
          )}
        </main>

        <SeoFooter isListPage={Boolean(initialFilters)} />
      </div>
    </div>
  );
}
