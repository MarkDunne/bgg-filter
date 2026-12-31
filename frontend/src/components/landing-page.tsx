import { Filters } from "@/types/game";
import { ALL_GAMES, RATING_BOUNDS, MAX_GOLDILOCKS_RANK } from "@/lib/games";
import { createDefaultFilters, filterGames } from "@/lib/filter-games";
import { BEST_FOR_WEIGHT, type ListGuide } from "@/lib/question-pages";
import type { OpeningPick } from "@/lib/openings";
import { SITE_URL } from "@/lib/site";
import { SHORT_FINDERS } from "@/lib/evening-finder";
import { numberRulesHeading } from "@/lib/number-rules";
import { cn } from "@/lib/utils";
import { FilteredLinkScript } from "./filtered-link-script";
import { GameExplorer } from "./game-explorer";
import { JumpLink } from "./jump-link";
import { VoteListSection } from "./links-to-vote-lists";
import { GameTables, LINK_STYLE, ListSchemas, TextBlocks } from "./list-parts";
import { NumberRules } from "./number-rules";
import { PageHeader } from "./page-header";
import { PageIntro } from "./page-intro";
import { SeeAlso } from "./see-also";
import { SeoFooter } from "./seo-footer";
import { ThreeQuestions } from "./three-questions";

/** The parts below the finder that a page's opening links to. */
const TABLES_ID = "tables";
const RULES_ID = "what-changes";

/** On phones the search bar stays at the top of the screen, so a jump stops below it. */
const JUMP_TARGET = "max-w-5xl scroll-mt-20 outline-none sm:scroll-mt-4";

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
  /** Names the lists for two or four players right below the finder, instead of at the foot. */
  voteListsBelow?: boolean;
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
function BelowLink({ to, heading }: { to: string; heading: string }) {
  return (
    <p className="text-sm">
      <JumpLink to={to} className={LINK_STYLE}>
        {heading}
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
  voteListsBelow = false,
}: ExplorerPageLayoutProps) {
  const list = (guide ?? tableBelow)?.list;
  const rulesHeading = numberRulesHeading(canonicalPath);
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
          {guide && <BelowLink to={TABLES_ID} heading={guide.list.sections[0].heading} />}
          {rulesHeading && <BelowLink to={RULES_ID} heading={rulesHeading} />}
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
            <div id={TABLES_ID} tabIndex={-1} className={cn(JUMP_TARGET, "space-y-12")}>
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

          {rulesHeading && (
            // Outside the A/B test, so that both versions have it
            <div id={RULES_ID} tabIndex={-1} className={JUMP_TARGET}>
              <NumberRules path={canonicalPath} />
            </div>
          )}

          {/* Outside the A/B test too */}
          {voteListsBelow && <VoteListSection />}

          {tableBelow && (
            <div className="max-w-5xl">
              <GameTables list={tableBelow.list} note={tableBelow.howToRead} />
            </div>
          )}
        </main>

        <SeoFooter
          isListPage={Boolean(initialFilters)}
          path={canonicalPath}
          linksVoteLists={!voteListsBelow}
        />
      </div>
    </div>
  );
}
