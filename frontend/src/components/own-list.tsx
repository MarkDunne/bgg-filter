import { BookOpen, Hourglass, Info, Users, type LucideIcon } from "lucide-react";
import {
  ageText,
  depthText,
  EVENINGS,
  gamePage,
  playersText,
  timeText,
  type FinderGame,
  type Match,
} from "@/lib/evening-finder";
import type { OwnList, OwnListPage } from "@/lib/own-lists";
import { slugify } from "@/lib/slugify";
import { cn } from "@/lib/utils";
import { FIGURE_GRID, FIGURE_LABEL } from "./figure-grid";
import { GamePageLink } from "./game-page-link";
import { NAME_LINE } from "./name-line";

/** From this age on, the opening says it. Few people expect it of a game for a party. */
const HIGH_AGE = 16;

/** For the opening, in brackets after the name. */
export function shortFacts(game: FinderGame): string {
  const age = game.age !== null && game.age >= HIGH_AGE ? [`from age ${game.age}`] : [];
  return [playersText(game), timeText(game), ...age, game.tags.join(", ")].join(" · ");
}

/** For the opening: what the game is, and why it suits this table. */
export function shortReason({ game, tableNote }: Match): string {
  return `${game.line} ${tableNote && !tableNote.isWarning ? tableNote.text : game.why}`;
}

function Figure({ label, className, children }: { label: string; className?: string; children: string }) {
  return (
    <td className={cn("block text-sm tabular-nums sm:table-cell sm:px-3 sm:py-3 sm:align-top", className)}>
      {/* A text and not made by CSS, or a browser that translates the page leaves it in English */}
      <span className={FIGURE_LABEL}>{label}</span>{" "}
      {children}
    </td>
  );
}

function Remark({ Icon, isWarning = false, children }: { Icon: LucideIcon; isWarning?: boolean; children: string }) {
  return (
    <p
      className={cn(
        "flex gap-1.5 text-sm leading-relaxed",
        isWarning ? "font-medium text-[oklch(0.45_0.11_50)]" : "text-muted-foreground"
      )}
    >
      <Icon className="mt-1 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Which edition the facts are for, or where two sources differ. Leaves out what is about awards or the count of the rules, unless they are shown. */
function editionNote(game: FinderGame, page: OwnListPage): string | undefined {
  if (game.note?.startsWith("The rules") && !page.byRules) return undefined;
  return game.note
    ?.split(/(?<=\.) /)
    .filter((sentence) => !/\b(awards?|prizes) went\b/.test(sentence) && (page.byRules || !/\brules length\b/.test(sentence)))
    .join(" ");
}

function GameRow({ match, page, position }: { match: Match; page: OwnListPage; position: number }) {
  const { game, evening, tableNote, firstTime } = match;
  const link = gamePage(game);
  const edition = editionNote(game, page);
  const nameStyle = "font-display text-lg font-semibold leading-tight";
  return (
    <tr
      id={slugify(game.name)}
      className={cn(FIGURE_GRID, "scroll-mt-4 gap-x-3 gap-y-2.5 p-4 sm:table-row sm:p-0")}
    >
      <th
        scope="row"
        abbr={game.name}
        className="col-span-full space-y-1 wrap-break-word text-left font-normal sm:table-cell sm:px-4 sm:py-3 sm:align-top"
      >
        {link ? (
          <GamePageLink
            name={game.name}
            url={link.url}
            linkText={link.text}
            position={position}
            className={cn(nameStyle, NAME_LINE, "hover:text-primary")}
          />
        ) : (
          <span translate="no" className={nameStyle}>
            {game.name}
          </span>
        )}
        {link?.language && (
          <>
            <wbr className="hidden @max-[9.4lh]:inline" />
            <span className="ml-1.5 whitespace-nowrap text-xs text-muted-foreground">page in {link.language}</span>
          </>
        )}
        <p className="text-xs text-muted-foreground">
          {EVENINGS[evening].label} · {depthText(game)} · {game.tags.join(", ")}
        </p>
        <p className="leading-relaxed">
          {game.line} {game.why}
          {tableNote && !tableNote.isWarning && ` ${tableNote.text}`}
        </p>
        {tableNote?.isWarning && <Remark Icon={Users} isWarning>{tableNote.text}</Remark>}
        {firstTime && !page.hidesFirstTime && <Remark Icon={BookOpen} isWarning>{firstTime}</Remark>}
        {game.playedOnce && <Remark Icon={Hourglass} isWarning>{game.playedOnce}</Remark>}
        {edition && <Remark Icon={Info}>{edition}</Remark>}
      </th>
      <Figure label="Players">{playersText(game).replace(/ players?$/, "")}</Figure>
      <Figure label="Time">{timeText(game)}</Figure>
      <Figure label="Age">{ageText(game).replace(/^age /, "")}</Figure>
      {page.column && (
        <Figure label={page.column.label} className="col-span-full">
          {page.column.text(game)}
        </Figure>
      )}
    </tr>
  );
}

/** The groups of a list, each as a table that turns into cards on a phone. */
export function OwnListTables({ page, list }: { page: OwnListPage; list: OwnList }) {
  const games = list.groups.flatMap(({ matches }) => matches);
  const columns = ["Players", "Time", "Age", ...(page.column ? [page.column.label] : [])];
  return list.groups.map(({ heading, text, matches }) => (
    <section key={heading} className="space-y-2.5">
      <h2 className="font-display text-2xl font-bold tracking-tight">{heading}</h2>
      {text && <p className="leading-relaxed text-foreground/80">{text}</p>}
      <div className="@container overflow-hidden rounded-xl border bg-card shadow-2xs">
        <table className="block w-full sm:table sm:table-fixed">
          <thead className="hidden border-b sm:table-header-group">
            <tr>
              <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">
                Game, and why
              </th>
              {columns.map((label, index) => (
                <th
                  key={label}
                  scope="col"
                  className={cn(
                    "px-3 py-2 text-left align-bottom text-xs font-medium text-muted-foreground",
                    index === 3 ? "sm:w-32" : "sm:w-24"
                  )}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block divide-y sm:table-row-group">
            {matches.map((match) => (
              <GameRow
                key={match.game.name}
                match={match}
                page={page}
                position={games.indexOf(match) + 1}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  ));
}
