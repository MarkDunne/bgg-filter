"use client";

import { Game } from "@/types/game";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GameMetadata, PlayerRecommendations } from "./game-metadata";
import { ExternalLink, ChevronDown, ChevronUp, Pin, Bookmark, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatYear } from "@/lib/games";
import posthog from "posthog-js";

const MAX_DESCRIPTION_LENGTH = 420;

interface GameTableProps {
  games: Game[];
  highlightedGame: number | null;
  pinnedGame: number | null;
  mobileSelectedGame: number | null;
  shortlistSet: Set<number>;
  onHover: (id: number | null) => void;
  onPin: (id: number) => void;
  onMobileClick: (id: number) => void;
  onToggleShortlist: (id: number) => void;
  onFindSimilar: (game: Game) => void;
  setRowRef: (id: number, el: HTMLTableRowElement | null) => void;
}

function GoldilocksBadge({ score }: { score: number }) {
  if (score === 1) {
    return (
      <span className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground text-[11px] font-semibold px-2 py-0.5 tabular-nums">
        #1
      </span>
    );
  }
  if (score <= 3) {
    return (
      <span className="inline-flex items-center justify-center rounded-full bg-accent text-accent-foreground text-[11px] font-semibold px-2 py-0.5 tabular-nums">
        #{score}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground text-[11px] font-medium px-2 py-0.5 tabular-nums">
      {score}
    </span>
  );
}

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;

function MobileGameCard({
  game,
  isExpanded,
  isShortlisted,
  onClick,
  onToggleShortlist,
  onFindSimilar,
}: {
  game: Game;
  isExpanded: boolean;
  isShortlisted: boolean;
  onClick: () => void;
  onToggleShortlist: () => void;
  onFindSimilar: () => void;
}) {
  const ChevronIcon = isExpanded ? ChevronUp : ChevronDown;

  return (
    <div className="rounded-xl border bg-card shadow-2xs overflow-hidden">
      <div className="flex items-start p-3.5 gap-2">
        <button
          type="button"
          onClick={onClick}
          className="flex-1 min-w-0 text-left flex gap-3 items-start"
        >
          {game.thumbnail && (
            <img
              src={game.thumbnail}
              alt={game.name}
              loading="lazy"
              className="w-14 h-14 rounded-lg object-cover shrink-0 bg-muted"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-semibold text-sm leading-snug text-foreground break-words">
                  {game.name}
                </h3>
                <p className="text-xs text-muted-foreground">{formatYear(game.yearpublished)}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="sr-only">Goldilocks Score </span>
                <GoldilocksBadge score={game.goldilocks_score} />
                <ChevronIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {/* The dots also keep the facts apart for readers that see only the text */}
            <p className="text-xs mt-2 leading-[18px] text-muted-foreground">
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
              {game.bestwith.length > 0 && (
                <>
                  <span className="sr-only"> · </span>
                  <span className="block">Best: {game.bestwith.join(", ")}p</span>
                </>
              )}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleShortlist}
          aria-label={isShortlisted ? `Remove ${game.name} from shortlist` : `Add ${game.name} to shortlist`}
          className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-accent/50 shrink-0"
        >
          <Bookmark className={cn("h-4 w-4", isShortlisted && "fill-primary text-primary")} />
        </button>
      </div>

      {isExpanded && (
        <div className="px-3.5 pb-4 pt-3 border-t bg-muted/25 space-y-3">
          {game.description && (
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {truncate(game.description, MAX_DESCRIPTION_LENGTH)}
            </p>
          )}
          <GameMetadata game={game} showPlayersTime={false} />
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href={game.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                posthog.capture("external_link_clicked", {
                  game_id: game.id,
                  game_name: game.name,
                  link_location: "mobile_card",
                });
              }}
            >
              View on BoardGameGeek
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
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
  highlightedGame,
  pinnedGame,
  mobileSelectedGame,
  shortlistSet,
  onHover,
  onPin,
  onMobileClick,
  onToggleShortlist,
  onFindSimilar,
  setRowRef,
}: GameTableProps) {
  if (games.length === 0) return null;

  return (
    <>
      {/* Mobile list */}
      <div className="sm:hidden space-y-2.5">
        {games.map((game) => (
          <MobileGameCard
            key={game.id}
            game={game}
            isExpanded={game.id === mobileSelectedGame}
            isShortlisted={shortlistSet.has(game.id)}
            onClick={() => onMobileClick(game.id)}
            onToggleShortlist={() => onToggleShortlist(game.id)}
            onFindSimilar={() => onFindSimilar(game)}
          />
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block rounded-xl border bg-card shadow-xs overflow-hidden">
        <div className="max-h-[760px] overflow-y-auto overflow-x-hidden">
          <Table className="w-full table-fixed">
            <TableHeader className="sticky top-0 bg-card/95 backdrop-blur-xs z-10 border-b">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[41%]">Game</TableHead>
                <TableHead className="w-[11%] text-right">Rating</TableHead>
                <TableHead className="w-[11%] text-right">Weight</TableHead>
                <TableHead className="w-[11%] text-center">Score</TableHead>
                <TableHead className="w-[13%]">Players</TableHead>
                <TableHead className="w-[8%] text-right">Time</TableHead>
                <TableHead className="w-[5%] text-center" aria-label="Shortlist" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {games.map((game) => {
                const isHighlighted = game.id === highlightedGame;
                const isPinned = game.id === pinnedGame;
                const isShortlisted = shortlistSet.has(game.id);
                return (
                  <TableRow
                    key={game.id}
                    ref={(el) => setRowRef(game.id, el)}
                    className={cn(
                      "cursor-pointer transition-colors group",
                      isHighlighted && "bg-accent/70",
                      isPinned && "bg-accent/90"
                    )}
                    onMouseEnter={() => onHover(game.id)}
                    onMouseLeave={() => onHover(null)}
                    onClick={() => onPin(game.id)}
                  >
                    <TableCell className="py-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {game.thumbnail && (
                          <img
                            src={game.thumbnail}
                            alt=""
                            loading="lazy"
                            className="w-9 h-9 rounded-md object-cover shrink-0 bg-muted"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <a
                              href={game.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                e.stopPropagation();
                                posthog.capture("external_link_clicked", {
                                  game_id: game.id,
                                  game_name: game.name,
                                  link_location: "desktop_table",
                                });
                              }}
                              className="font-medium text-foreground truncate hover:text-primary transition-colors block min-w-0"
                              aria-label={`${game.name} — opens BoardGameGeek in new tab`}
                            >
                              {game.name}
                            </a>
                            {isPinned && (
                              <Pin className="h-3 w-3 text-primary shrink-0" aria-label="Pinned" />
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground tabular-nums">
                            {formatYear(game.yearpublished)}
                          </div>
                        </div>
                      </div>
                    </TableCell>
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
                    <TableCell className="text-right text-muted-foreground text-xs tabular-nums">
                      {game.playing_time}m
                    </TableCell>
                    <TableCell className="text-center px-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleShortlist(game.id);
                        }}
                        aria-label={
                          isShortlisted
                            ? `Remove ${game.name} from shortlist`
                            : `Add ${game.name} to shortlist`
                        }
                        title={isShortlisted ? "Remove from shortlist" : "Add to game night shortlist"}
                        className={cn(
                          "p-1 rounded-md transition-opacity cursor-pointer",
                          isShortlisted
                            ? "text-primary opacity-100"
                            : "text-muted-foreground opacity-35 group-hover:opacity-100 hover:text-primary"
                        )}
                      >
                        <Bookmark className={cn("h-3.5 w-3.5", isShortlisted && "fill-primary")} />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
