import { Filters } from "@/types/game";
import { ALL_GAMES, RATING_BOUNDS, MAX_GOLDILOCKS_RANK } from "@/lib/games";
import { createDefaultFilters, filterGames } from "@/lib/filter-games";
import { BEST_FOR_WEIGHT, type ListGuide } from "@/lib/question-pages";
import type { GameList } from "@/lib/game-lists";
import type { OpeningPick } from "@/lib/openings";
import { SITE_URL } from "@/lib/site";
import { SHORT_FINDERS } from "@/lib/evening-finder";
import { FilteredLinkScript } from "./filtered-link-script";
import { GameExplorer } from "./game-explorer";
import { JumpLink } from "./jump-link";
import { GameTables, LINK_STYLE, ListSchemas, TextBlocks } from "./list-parts";
import { PageHeader } from "./page-header";
import { PageIntro } from "./page-intro";
import { SeeAlso } from "./see-also";
import { SeoFooter } from "./seo-footer";
import { ThreeQuestions } from "./three-questions";

const TABLES_ID = "tables";

interface ExplorerPageLayoutProps {
  h1: string;
  /** The games that the opening names, before the subtitle. */
  picks?: OpeningPick[];
  subtitle: string;
  /** Shown in full under the opening, which phones cut to two lines. */
  introLink?: React.ReactNode;
  initialFilters?: Partial<Filters>;
  pageName?: string;
  breadcrumbLabel?: string;
  canonicalPath?: string;
  /** Tables and advice below the finder, with a link to them under the opening. */
  guide?: ListGuide;
  /** Only a table below the finder. */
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

/** Says the same as the heading that it leads to. Phones cut the opening, so it stands apart. */
function TablesLink({ list }: { list: GameList }) {
  return (
    <p className="text-sm">
      <JumpLink to={TABLES_ID} className={LINK_STYLE}>
        {list.sections[0].heading}
      </JumpLink>
    </p>
  );
}

export function ExplorerPageLayout({
  h1,
  picks,
  subtitle,
  introLink,
  initialFilters,
  pageName = "home",
  breadcrumbLabel,
  canonicalPath = "/",
  guide,
  tableBelow,
}: ExplorerPageLayoutProps) {
  const list = (guide ?? tableBelow)?.list;
  const shortFinder = SHORT_FINDERS[canonicalPath];
  const explorer = (
    <GameExplorer initialFilters={initialFilters} pageName={pageName} pageTitle={h1} />
  );

  return (
    <div className="min-h-screen">
      {list ? (
        <ListSchemas path={canonicalPath} name={h1} breadcrumbLabel={breadcrumbLabel} list={list} />
      ) : (
        <FinderListSchema h1={h1} canonicalPath={canonicalPath} initialFilters={initialFilters} />
      )}

      <div className="container mx-auto px-3.5 sm:px-6 py-5 sm:py-8 max-w-[1480px]">
        <PageHeader h1={h1} breadcrumbLabel={breadcrumbLabel}>
          <PageIntro picks={picks} text={subtitle} />
          {introLink}
          {guide && <TablesLink list={guide.list} />}
          <SeeAlso path={canonicalPath} />
        </PageHeader>

        <main role="main" className="space-y-12">
          <FilteredLinkScript />
          {shortFinder ? (
            <ThreeQuestions location={pageName === "home" ? "home" : "list_page"} short={shortFinder}>
              {explorer}
            </ThreeQuestions>
          ) : (
            explorer
          )}

          {guide && (
            // On phones the search bar stays at the top of the screen, so a jump stops below it
            <div
              id={TABLES_ID}
              tabIndex={-1}
              className="max-w-5xl scroll-mt-20 space-y-12 outline-none sm:scroll-mt-4"
            >
              <div className="space-y-6">
                <GameTables list={guide.list} note={guide.howToRead} />
                <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  {BEST_FOR_WEIGHT}
                </p>
              </div>
              <TextBlocks heading={guide.adviceHeading} blocks={guide.advice} />
              <TextBlocks heading="Questions people ask" blocks={guide.questions} />
            </div>
          )}

          {tableBelow && (
            <div className="max-w-5xl">
              <GameTables list={tableBelow.list} note={tableBelow.howToRead} />
            </div>
          )}
        </main>

        {/* The pages of the three-questions test stay as they are until it ends. Then all get these links. */}
        <SeoFooter isListPage={Boolean(initialFilters)} linksOwnLists={!shortFinder} />
      </div>
    </div>
  );
}
