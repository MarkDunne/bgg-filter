"use client";

import { type RefObject, useEffect, useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Game } from "@/types/game";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChangingText } from "./changing-text";
import { GameDescription } from "./game-description";
import { GameMetadata, PlayerRecommendations } from "./game-metadata";
import { ExternalLink, ChevronDown, ChevronUp, Pin, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatYear } from "@/lib/games";
import { TRACKED_DEPTHS } from "@/hooks/use-list-tracking";
import { SaveButton } from "./save-button";
import { SEE_GAME_STYLE, SeeGameText } from "./see-game-link";
import { BggLink } from "./tracked-links";

const MAX_DESCRIPTION_LENGTH = 420;

/** Tailwind's `sm`, where the cards make way for the table. */
const TABLE_QUERY = "(min-width: 40rem)";

function onTableQueryChange(onChange: () => void) {
  const query = window.matchMedia(TABLE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Null in the served HTML, which holds both layouts because the server can't know the width. */
function useHasTable(): boolean | null {
  return useSyncExternalStore(
    onTableQueryChange,
    () => window.matchMedia(TABLE_QUERY).matches,
    () => null
  );
}

interface GameTableProps {
  games: Game[];
  /** How many games to draw. The rest wait for `onShowMore`. */
  drawnCount: number;
  onShowMore: () => void;
  /** The box that the table scrolls in. */
  tableBoxRef: RefObject<HTMLDivElement | null>;
  highlightedGame: number | null;
  pinnedGame: number | null;
  mobileSelectedGame: number | null;
  shortlistSet: Set<number>;
  onHover: (id: number | null) => void;
  onPin: (id: number) => void;
  /** Pins the game and goes on to its details, for whoever pressed a key. */
  onOpenDetails: (id: number) => void;
  onMobileClick: (id: number) => void;
  onToggleShortlist: (id: number) => void;
  onFindSimilar: (game: Game) => void;
  setRowRef: (id: number, el: HTMLTableRowElement | null) => void;
}

function GoldilocksBadge({ score }: { score: number }) {
  if (score === 1) {
    return (
      <ChangingText className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground text-[0.6875rem] font-semibold px-2 py-0.5 tabular-nums">
        #1
      </ChangingText>
    );
  }
  if (score <= 3) {
    return (
      <ChangingText className="inline-flex items-center justify-center rounded-full bg-accent text-accent-foreground text-[0.6875rem] font-semibold px-2 py-0.5 tabular-nums">
        {`#${score}`}
      </ChangingText>
    );
  }
  return (
    <ChangingText className="inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground text-[0.6875rem] font-medium px-2 py-0.5 tabular-nums">
      {`${score}`}
    </ChangingText>
  );
}

/** Lets useListTracking see how far down the list a visitor gets. */
const depthMark = (position: number) =>
  TRACKED_DEPTHS.includes(position) ? position : undefined;

function ShowMore({
  shown,
  total,
  onShowMore,
}: {
  shown: number;
  total: number;
  onShowMore: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-3 text-sm text-muted-foreground tabular-nums">
      <ChangingText>{`Showing ${shown} of ${total}`}</ChangingText>
      <Button type="button" variant="outline" onClick={onShowMore}>
        Show more games
      </Button>
    </div>
  );
}

function MobileGameCard({
  game,
  position,
  isExpanded,
  isShortlisted,
  onClick,
  onToggleShortlist,
  onFindSimilar,
}: {
  game: Game;
  position: number;
  isExpanded: boolean;
  isShortlisted: boolean;
  onClick: () => void;
  onToggleShortlist: () => void;
  onFindSimilar: () => void;
}) {
  const ChevronIcon = isExpanded ? ChevronUp : ChevronDown;
  const bestWith =
    game.bestwith.length > 0 &&
    `Best with ${game.bestwith.join(", ")} ${game.bestwith.join() === "1" ? "player" : "players"}`;

  // With very large text a picture, name or badge takes a line of its own instead of breaking words
  return (
    <div
      data-depth={depthMark(position)}
      className="rounded-xl border bg-card shadow-2xs overflow-hidden"
    >
      <div className="relative p-3.5 pb-1.5">
        {/* Its ::after makes the whole of this part open the card, except where the row below is */}
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={onClick}
          className="w-full text-left flex flex-wrap gap-3 items-start after:absolute after:inset-0"
        >
          {game.thumbnail && (
            <img
              src={game.thumbnail}
              alt="" // The name stands beside it
              loading="lazy"
              className="w-14 h-14 rounded-lg object-cover shrink-0 bg-muted"
            />
          )}
          <div className="w-min min-w-0 grow">
            <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
              <div className="w-min min-w-0 grow">
                <h3
                  translate="no"
                  className="font-semibold text-sm leading-snug text-foreground break-words"
                >
                  {game.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {[formatYear(game.yearpublished), bestWith].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="sr-only">Goldilocks Score </span>
                <GoldilocksBadge score={game.goldilocks_score} />
                <ChevronIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {/* The dots also keep the facts apart for readers that see only the text */}
            <p className="text-xs mt-2 leading-[1.125rem] text-muted-foreground">
              <span className="whitespace-nowrap">
                Rating{" "}
                <strong className="font-mono text-foreground tabular-nums">
                  {game.bayesaverage.toFixed(2)}
                </strong>
              </span>
              {" · "}
              <span className="whitespace-nowrap">
                Weight{" "}
                <strong className="font-mono text-foreground tabular-nums">
                  {game.complexity.toFixed(2)}
                </strong>
              </span>
              {game.playing_time > 0 && (
                <>
                  {" · "}
                  <span className="whitespace-nowrap">{game.playing_time} min</span>
                </>
              )}
            </p>
          </div>
        </button>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
          <BggLink
            game={game}
            location="mobile_card"
            position={position}
            isCardButton
            className={SEE_GAME_STYLE}
          >
            <SeeGameText gameName={game.name} />
          </BggLink>
          <SaveButton
            gameName={game.name}
            isSaved={isShortlisted}
            onToggle={onToggleShortlist}
            className="relative -mr-2 ml-auto min-h-10 max-w-max shrink grow basis-28 px-2 text-left whitespace-normal"
          />
        </div>
      </div>

      {isExpanded && (
        <div className="px-3.5 pb-4 pt-3 border-t bg-muted/25 space-y-3">
          <GameDescription key={game.id} gameId={game.id} maxLength={MAX_DESCRIPTION_LENGTH} />
          <GameMetadata game={game} showPlayersTime={false} />
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <BggLink
              game={game}
              location="mobile_card"
              position={position}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              View on BoardGameGeek
              <ExternalLink className="h-3.5 w-3.5" />
            </BggLink>
            <button
              type="button"
              onClick={onFindSimilar}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Games like this
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function GameTable({
  games,
  drawnCount,
  onShowMore,
  tableBoxRef,
  highlightedGame,
  pinnedGame,
  mobileSelectedGame,
  shortlistSet,
  onHover,
  onPin,
  onOpenDetails,
  onMobileClick,
  onToggleShortlist,
  onFindSimilar,
  setRowRef,
}: GameTableProps) {
  const hasTable = useHasTable();
  const cardsRef = useRef<HTMLDivElement>(null);
  const tableEndRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const wasLastKeyTab = useRef(false);

  const drawnGames = games.slice(0, drawnCount);
  const hasMore = drawnGames.length < games.length;

  // The table scrolls in a box of its own, so it can grow by itself when someone nears its end.
  // Not for the Tab key, which would have to go through all the games to leave it.
  // The cards can't: the chart and the page's footer come after them.
  useEffect(() => {
    const end = tableEndRef.current;
    if (!end || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // The Tab key keeps the focus in view. Page Down or the wheel leave it behind.
        const focused = tableRef.current?.querySelector(":focus-visible")?.getBoundingClientRect();
        const isTabbing =
          wasLastKeyTab.current && focused && focused.bottom > (entry.rootBounds?.top ?? 0);
        if (entry.isIntersecting && !isTabbing) onShowMore();
      },
      { root: tableBoxRef.current, rootMargin: "0px 0px 400px 0px" }
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasTable, hasMore, onShowMore, tableBoxRef]);

  const handleShowMoreCards = () => {
    flushSync(onShowMore);
    // Keyboard and screen reader users go on from the first new card
    cardsRef.current?.children[drawnCount]
      ?.querySelector("button")
      ?.focus({ preventScroll: true });
  };

  const handleShowMoreRows = () => {
    flushSync(onShowMore);
    tableRef.current?.tBodies[0].rows[drawnCount]
      ?.querySelector("button")
      ?.focus({ preventScroll: true });
  };

  if (games.length === 0) return null;

  // Without scripts the button would do nothing, so the served HTML goes without
  const canShowMore = hasMore && hasTable !== null;
  const progress = { shown: drawnGames.length, total: games.length };

  return (
    <>
      {/* Mobile list */}
      {!hasTable && (
        <div className="sm:hidden">
          <div ref={cardsRef} className="space-y-2.5">
            {drawnGames.map((game, index) => (
              <MobileGameCard
                key={game.id}
                game={game}
                position={index + 1}
                isExpanded={game.id === mobileSelectedGame}
                isShortlisted={shortlistSet.has(game.id)}
                onClick={() => onMobileClick(game.id)}
                onToggleShortlist={() => onToggleShortlist(game.id)}
                onFindSimilar={() => onFindSimilar(game)}
              />
            ))}
          </div>
          {canShowMore && <ShowMore {...progress} onShowMore={handleShowMoreCards} />}
        </div>
      )}

      {/* Desktop table */}
      {hasTable !== false && (
        <div className="hidden sm:block rounded-xl border bg-card shadow-xs overflow-hidden">
          <div
            ref={tableBoxRef}
            onKeyDown={(event) => {
              wasLastKeyTab.current = event.key === "Tab";
            }}
            className="max-h-[760px] overflow-y-auto overflow-x-hidden"
          >
            <Table ref={tableRef} aria-label="Games" className="w-full table-fixed">
              <TableHeader className="sticky top-0 bg-card/95 backdrop-blur-xs z-10 border-b">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[42%]">Game</TableHead>
                  <TableHead className="w-[11%] text-right">Rating</TableHead>
                  <TableHead className="w-[11%] text-right">Weight</TableHead>
                  <TableHead className="w-[11%] text-center">Score</TableHead>
                  <TableHead className="w-[15%]">Players</TableHead>
                  <TableHead className="w-[10%] text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drawnGames.map((game, index) => {
                  const isHighlighted = game.id === highlightedGame;
                  const isPinned = game.id === pinnedGame;
                  const isShortlisted = shortlistSet.has(game.id);
                  return (
                    <TableRow
                      key={game.id}
                      ref={(el) => setRowRef(game.id, el)}
                      data-depth={depthMark(index + 1)}
                      className={cn(
                        "cursor-pointer transition-colors group",
                        isHighlighted && "bg-accent/70",
                        isPinned && "bg-accent/90"
                      )}
                      onMouseEnter={() => onHover(game.id)}
                      onMouseLeave={() => onHover(null)}
                      onClick={() => onPin(game.id)}
                    >
                      <th scope="row" abbr={game.name} className="whitespace-nowrap px-2 py-2.5 text-left font-normal">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* For the keyboard. The pointer goes through it to the row, so a click leaves
                              no focus here, where the space bar would press it instead of scrolling. */}
                          <button
                            type="button"
                            aria-label={`Details: ${game.name}`}
                            aria-pressed={isPinned}
                            onClick={(event) => {
                              if (isPinned) return; // The row unpins it
                              event.stopPropagation();
                              onOpenDetails(game.id);
                            }}
                            className="pointer-events-none h-9 w-9 shrink-0 rounded-md"
                          >
                            {game.thumbnail && (
                              <img
                                src={game.thumbnail}
                                alt=""
                                loading="lazy"
                                className="h-9 w-9 rounded-md bg-muted object-cover"
                              />
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <BggLink
                                game={game}
                                location="desktop_table"
                                position={index + 1}
                                translate="no"
                                className="font-medium text-foreground truncate hover:text-primary transition-colors block min-w-0"
                                aria-label={`${game.name} — opens BoardGameGeek in new tab`}
                              >
                                {game.name}
                              </BggLink>
                              {isPinned && (
                                <Pin className="h-3 w-3 text-primary shrink-0" aria-label="Pinned" />
                              )}
                            </div>
                            <div className="flex items-center gap-2.5 text-xs text-muted-foreground tabular-nums">
                              {formatYear(game.yearpublished)}
                              <SaveButton
                                gameName={game.name}
                                isSaved={isShortlisted}
                                onToggle={() => onToggleShortlist(game.id)}
                                className="-my-1 py-1"
                              />
                            </div>
                          </div>
                        </div>
                      </th>
                      <TableCell className="text-right font-mono tabular-nums text-sm">
                        {game.bayesaverage.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-sm">
                        {game.complexity.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        <GoldilocksBadge score={game.goldilocks_score} />
                      </TableCell>
                      <TableCell className="truncate">
                        <PlayerRecommendations game={game} />
                      </TableCell>
                      <TableCell className="whitespace-normal pl-0 text-right text-muted-foreground text-xs tabular-nums">
                        {`${game.playing_time} min`}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <div ref={tableEndRef}>
              {canShowMore && <ShowMore {...progress} onShowMore={handleShowMoreRows} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
