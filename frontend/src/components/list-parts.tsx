import { cn } from "@/lib/utils";
import { formatYear } from "@/lib/games";
import { slugify } from "@/lib/slugify";
import type { GameGroup, GameList, ListedGame } from "@/lib/game-lists";
import type { ListGuide, QuestionPage } from "@/lib/question-pages";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { BggLink } from "./tracked-links";

/* What the pages with a question and the pages with the finder on them have in common. */

/** How many shared traits a row names. The first ones say the most. */
const TRAITS_SHOWN = 4;

export const LINK_STYLE = "font-medium text-primary underline underline-offset-2 hover:no-underline";

/** Shows on a phone, where nothing hovers, that a game's name is a link. */
export const NAME_LINE = "underline decoration-primary/75 underline-offset-2 hover:decoration-primary";

/** [1, 2, 3, 5] becomes "1–3, 5". */
export function formatCounts(counts: number[]): string {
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
    <td className={cn("block text-sm tabular-nums sm:table-cell sm:px-3 sm:py-2.5 sm:align-top", className)}>
      {/* A text and not made by CSS, or a browser that translates the page leaves it in English */}
      <span className="block text-xs text-muted-foreground sm:hidden">{label}</span>{" "}
      {children}
    </td>
  );
}

type ComparedWith = QuestionPage["comparedWith"];

function GameRow({
  listed,
  position,
  comparedWith,
  showsRecommended,
  underlinesNames,
}: {
  listed: ListedGame;
  position?: number;
  comparedWith: ComparedWith;
  showsRecommended: boolean;
  underlinesNames: boolean;
}) {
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
        <BggLink
          // Only what the link needs: all of it is sent to the browser once more
          game={{ id: game.id, name: game.name, link: game.link }}
          location="list"
          position={position}
          translate="no"
          className={cn(
            "font-medium text-foreground hover:text-primary",
            underlinesNames ? NAME_LINE : "hover:underline"
          )}
        >
          {game.name}
        </BggLink>{" "}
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
      <Figure label="Voted best with" className={showsRecommended ? undefined : "col-span-2"}>
        {formatCounts(game.bestwith) || "no clear winner"}
      </Figure>
      {showsRecommended && (
        <Figure label="Also good with">
          {formatCounts(game.recommendedwith.filter((count) => !game.bestwith.includes(count))) ||
            "no other"}
        </Figure>
      )}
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

function GroupTable({
  group,
  positions,
  comparedWith,
  showsRecommended,
  underlinesNames,
}: {
  group: GameGroup;
  positions: Map<number, number>;
  comparedWith: ComparedWith;
  showsRecommended: boolean;
  underlinesNames: boolean;
}) {
  const columns = [
    { label: "Game", width: comparedWith ? "sm:w-[25%]" : "sm:w-[40%]" },
    { label: "Complexity", width: "sm:w-[11%]" },
    { label: "BGG rating", width: "sm:w-[10%]" },
    { label: "Time", width: "sm:w-[10%]" },
    { label: "Players", width: "sm:w-[8%]" },
    {
      label: "Voted best with",
      width: comparedWith ? "sm:w-[9%]" : showsRecommended ? "sm:w-[10%]" : "sm:w-[21%]",
    },
    ...(showsRecommended ? [{ label: "Also good with", width: "sm:w-[11%]" }] : []),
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
              <GameRow
                key={listed.game.id}
                listed={listed}
                position={positions.get(listed.game.id)}
                comparedWith={comparedWith}
                showsRecommended={showsRecommended}
                underlinesNames={underlinesNames}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** All the games in the tables, in the order of the page. */
const gamesOf = (list: GameList) => list.sections.flatMap((s) => s.groups.flatMap((g) => g.games));

/** The tables of a list, under a heading for each section. */
export function GameTables({
  list,
  note,
  comparedWith,
  showsRecommended = false,
  underlinesNames = false,
}: {
  list: GameList;
  /** Shown under the first heading. */
  note?: React.ReactNode;
  comparedWith?: ComparedWith;
  /** Adds the numbers of players that voters recommend besides the best ones. */
  showsRecommended?: boolean;
  /** Not yet on the pages of the A/B test three-questions, which counts taps on these names. */
  underlinesNames?: boolean;
}) {
  const positions = new Map(gamesOf(list).map(({ game }, index) => [game.id, index + 1]));
  return list.sections.map((section, index) => (
    <section key={section.heading} className="space-y-6">
      <div className="max-w-3xl space-y-1.5">
        <h2 className="font-display text-2xl font-bold text-foreground">{section.heading}</h2>
        {note && index === 0 && (
          <p className="text-sm leading-relaxed text-muted-foreground">{note}</p>
        )}
      </div>
      {section.groups.map((group) => (
        <GroupTable
          key={group.heading}
          group={group}
          positions={positions}
          comparedWith={comparedWith}
          showsRecommended={showsRecommended}
          underlinesNames={underlinesNames}
        />
      ))}
    </section>
  ));
}

export function TextBlocks({ heading, blocks }: { heading: string; blocks: ListGuide["advice"] }) {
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

/** Tells search engines which games the page's tables hold, and where the page belongs. */
export function ListSchemas({
  path,
  name,
  breadcrumbLabel,
  list,
}: {
  path: string;
  name: string;
  /** Not on the home page, which is where the breadcrumb starts. */
  breadcrumbLabel?: string;
  list: GameList;
}) {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const games = gamesOf(list);
  const schemas = [
    ...(breadcrumbLabel
      ? [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
              { "@type": "ListItem", position: 2, name: breadcrumbLabel, item: url },
            ],
          },
        ]
      : []),
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name,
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
  return schemas.map((schema) => (
    <script
      key={schema["@type"]}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  ));
}
