import Link from "next/link";
import { cn } from "@/lib/utils";
import { RATING_BOUNDS, formatYear, slugify } from "@/lib/games";
import { createDefaultFilters, filtersToSearchParams } from "@/lib/filter-games";
import type { GameGroup, ListedGame } from "@/lib/game-lists";
import type { QuestionPage } from "@/lib/question-pages";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { PageHeader } from "./page-header";
import { GameLink, PageViewed } from "./question-page-tracking";
import { SeoFooter } from "./seo-footer";

/** How many shared traits a row names. The first ones say the most. */
const TRAITS_SHOWN = 4;

const LINK_STYLE = "font-medium text-primary underline underline-offset-2 hover:no-underline";

/** [1, 2, 3, 5] becomes "1–3, 5". */
function formatCounts(counts: number[]): string {
  const ranges: [number, number][] = [];
  for (const count of counts) {
    const last = ranges.at(-1);
    if (last && count === last[1] + 1) last[1] = count;
    else ranges.push([count, count]);
  }
  return ranges.map(([from, to]) => (from === to ? from : `${from}–${to}`)).join(", ");
}

function formatGap(gap: number): string {
  if (gap === 0) return "the same";
  return `${Math.abs(gap).toFixed(1)} ${gap < 0 ? "lighter" : "heavier"}`;
}

function finderAddress(page: QuestionPage): string {
  const defaults = createDefaultFilters(RATING_BOUNDS);
  return `/?${filtersToSearchParams({ ...defaults, ...page.initialFilters }, defaults)}`;
}

/** One figure of a game: a table cell, and on phones a small labelled value. */
function Figure({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <td
      data-label={label}
      className={cn(
        "block text-sm tabular-nums before:block before:text-xs before:text-muted-foreground before:content-[attr(data-label)]",
        "sm:table-cell sm:px-3 sm:py-2.5 sm:align-top sm:before:hidden",
        className
      )}
    >
      {children}
    </td>
  );
}

type ComparedWith = QuestionPage["comparedWith"];

function GameRow({ listed, comparedWith }: { listed: ListedGame; comparedWith: ComparedWith }) {
  const { game, isBestForWeight, likeness } = listed;
  return (
    <tr
      id={slugify(game.name)}
      className="grid grid-cols-3 gap-x-3 gap-y-2 p-3.5 scroll-mt-4 sm:table-row sm:p-0"
    >
      <th
        scope="row"
        className="col-span-3 text-left font-normal sm:table-cell sm:px-3 sm:py-2.5 sm:align-top"
      >
        <GameLink
          id={game.id}
          name={game.name}
          href={game.link}
          className="font-medium text-foreground hover:text-primary hover:underline"
        />{" "}
        <span className="text-xs text-muted-foreground">{formatYear(game.yearpublished)}</span>
        {isBestForWeight && (
          <span className="mt-1 block w-fit rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
            Best rated for its weight
          </span>
        )}
      </th>
      <Figure label="Complexity">
        {game.complexity.toFixed(2)}
        {likeness && (
          <span className="block text-xs text-muted-foreground">
            {formatGap(likeness.complexityGap)}
          </span>
        )}
      </Figure>
      <Figure label="BGG rating">{game.bayesaverage.toFixed(2)}</Figure>
      <Figure label="Time">{game.playing_time > 0 ? `${game.playing_time} min` : "not given"}</Figure>
      <Figure label="Players">
        {game.min_players === game.max_players
          ? game.min_players
          : `${game.min_players}–${game.max_players}`}
      </Figure>
      <Figure label="Voted best with" className="col-span-2">
        {formatCounts(game.bestwith) || "no clear winner"}
      </Figure>
      {likeness && comparedWith && (
        <Figure label={`Shares with ${comparedWith.name}`} className="col-span-3">
          {likeness.shared.slice(0, TRAITS_SHOWN).join(", ")}
          <span className="block text-xs text-muted-foreground">
            {likeness.sharedCount} of {comparedWith.name}’s {comparedWith.traitCount} labels
          </span>
        </Figure>
      )}
    </tr>
  );
}

function GroupTable({ group, comparedWith }: { group: GameGroup; comparedWith: ComparedWith }) {
  const columns = [
    { label: "Game", width: comparedWith ? "sm:w-[25%]" : "sm:w-[40%]" },
    { label: "Complexity", width: "sm:w-[11%]" },
    { label: "BGG rating", width: "sm:w-[10%]" },
    { label: "Time", width: "sm:w-[10%]" },
    { label: "Players", width: "sm:w-[8%]" },
    { label: "Voted best with", width: comparedWith ? "sm:w-[9%]" : "sm:w-[21%]" },
    ...(comparedWith ? [{ label: `Shares with ${comparedWith.name}`, width: "sm:w-[27%]" }] : []),
  ];
  return (
    <section className="space-y-2">
      <h3 className="font-display text-lg font-semibold text-foreground">
        {group.heading}
        {group.games.length < group.total && (
          <span className="ml-2 whitespace-nowrap font-sans text-sm font-normal text-muted-foreground">
            first {group.games.length} of {group.total}
          </span>
        )}
      </h3>
      <div className="overflow-hidden rounded-xl border bg-card shadow-2xs">
        <table className="block w-full sm:table sm:table-fixed">
          <thead className="hidden border-b sm:table-header-group">
            <tr>
              {columns.map(({ label, width }) => (
                <th
                  key={label}
                  scope="col"
                  className={cn("px-3 py-2 text-left align-bottom text-xs font-medium text-muted-foreground", width)}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block divide-y sm:table-row-group">
            {group.games.map((listed) => (
              <GameRow key={listed.game.id} listed={listed} comparedWith={comparedWith} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TextBlocks({ heading, blocks }: { heading: string; blocks: QuestionPage["advice"] }) {
  return (
    <section className="max-w-3xl space-y-4">
      <h2 className="font-display text-2xl font-bold text-foreground">{heading}</h2>
      {blocks.map((block) => (
        <div key={block.heading} className="space-y-1">
          <h3 className="font-semibold text-foreground">{block.heading}</h3>
          <p className="leading-relaxed text-foreground/80">{block.text}</p>
        </div>
      ))}
    </section>
  );
}

function structuredData(page: QuestionPage) {
  const url = `${SITE_URL}${page.path}`;
  const games = page.list.sections.flatMap((s) => s.groups.flatMap((g) => g.games));
  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: page.label, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: page.h1,
      url,
      numberOfItems: games.length,
      itemListElement: games.map(({ game }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: game.name,
        url: `${url}#${slugify(game.name)}`,
      })),
    },
  ];
}

export function QuestionPageLayout({ page }: { page: QuestionPage }) {
  return (
    <div className="min-h-screen">
      {structuredData(page).map((schema) => (
        <script
          key={schema["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <PageViewed page={`${page.group}_${page.slug}`} totalGames={page.list.total} />

      <div className="container mx-auto px-3.5 sm:px-6 py-5 sm:py-8 max-w-[1080px]">
        <PageHeader h1={page.h1} breadcrumbLabel={page.label}>
          <p className="leading-relaxed text-foreground/80">{page.intro}</p>
          <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{page.howToRead}</p>
        </PageHeader>

        <main className="space-y-12">
          {page.list.sections.map((section) => (
            <section key={section.heading} className="space-y-6">
              <h2 className="font-display text-2xl font-bold text-foreground">{section.heading}</h2>
              {section.groups.map((group) => (
                <GroupTable key={group.heading} group={group} comparedWith={page.comparedWith} />
              ))}
            </section>
          ))}
          <p>
            <Link href={finderAddress(page)} prefetch={false} className={LINK_STYLE}>
              {page.finderLinkText}
            </Link>
          </p>

          <TextBlocks heading={page.adviceHeading} blocks={page.advice} />
          <TextBlocks heading="Questions people ask" blocks={page.questions} />

          <nav aria-labelledby="keep-looking" className="space-y-2">
            <h2 id="keep-looking" className="font-display text-2xl font-bold text-foreground">
              Keep looking
            </h2>
            <ul className="space-y-1.5">
              {page.related.map((link) => (
                <li key={link.path}>
                  <Link href={link.path} prefetch={false} className={LINK_STYLE}>
                    {link.text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </main>

        <SeoFooter />
      </div>
    </div>
  );
}
