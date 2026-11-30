"use client";

import { Game } from "@/types/game";
import { Bookmark, ExternalLink, Pin, SlidersHorizontal } from "lucide-react";
import { GameMetadata, formatPlayers } from "./game-metadata";
import { cn } from "@/lib/utils";
import { formatYear } from "@/lib/games";
import posthog from "posthog-js";

interface GameDetailCardProps {
  game: Game | null;
  isPinned?: boolean;
  isShortlisted?: boolean;
  onUnpin?: () => void;
  onToggleShortlist?: (id: number) => void;
  onMatchWeight?: (game: Game) => void;
}

export function GameDetailCard({
  game,
  isPinned,
  isShortlisted,
  onUnpin,
  onToggleShortlist,
  onMatchWeight,
}: GameDetailCardProps) {
  if (!game) {
    return (
      <div className="rounded-xl border border-dashed bg-card/60 p-6 min-h-[170px] flex flex-col items-center justify-center text-center gap-1">
        <p className="text-sm font-medium text-foreground/80">Inspect any game</p>
        <p className="text-xs text-muted-foreground">
          Hover a row or scatter dot to preview, or click to pin it here.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card shadow-xs p-4 sm:p-5 space-y-3.5">
      <div className="flex gap-4">
        {game.thumbnail && (
          <img
            src={game.thumbnail}
            alt={game.name}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover shrink-0 bg-muted shadow-2xs"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-lg leading-tight text-foreground truncate">
                {game.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                {formatYear(game.yearpublished)} · {game.usersrated.toLocaleString()} ratings
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isPinned && onUnpin && (
                <button
                  type="button"
                  onClick={onUnpin}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full hover:bg-primary/15 cursor-pointer"
                  title="Unpin game"
                >
                  <Pin className="h-3 w-3" />
                  Pinned
                </button>
              )}
              {onToggleShortlist && (
                <button
                  type="button"
                  onClick={() => onToggleShortlist(game.id)}
                  className={cn(
                    "p-1.5 rounded-md border transition-colors cursor-pointer",
                    isShortlisted
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-background/60 border-border text-muted-foreground hover:text-foreground"
                  )}
                  title={isShortlisted ? "Remove from shortlist" : "Add to game night shortlist"}
                  aria-label={isShortlisted ? "Remove from shortlist" : "Add to shortlist"}
                >
                  <Bookmark className={cn("h-3.5 w-3.5", isShortlisted && "fill-primary")} />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
            <span className="px-2 py-0.5 rounded-md bg-muted font-mono tabular-nums">
              Rating <strong>{game.bayesaverage.toFixed(2)}</strong>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-muted font-mono tabular-nums">
              Weight <strong>{game.complexity.toFixed(2)}</strong>/5
            </span>
            <span className="px-2 py-0.5 rounded-md bg-primary/12 text-primary font-semibold tabular-nums">
              Goldilocks #{game.goldilocks_score}
            </span>
          </div>

          <p className="text-xs text-muted-foreground mt-2">
            {formatPlayers(game, false)}
            {game.bestwith.length > 0 && ` (best: ${game.bestwith.join(", ")})`}
            {" · "}
            {game.playing_time} min
          </p>
        </div>
      </div>

      {game.description && (
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-5 whitespace-pre-line">
          {game.description}
        </p>
      )}

      <GameMetadata game={game} showPlayersTime={false} />

      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
        <a
          href={game.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          onClick={() => {
            posthog.capture("external_link_clicked", {
              game_id: game.id,
              game_name: game.name,
              link_location: "detail_card",
            });
          }}
        >
          View on BoardGameGeek
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        {onMatchWeight && (
          <button
            type="button"
            onClick={() => onMatchWeight(game)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Similar weight (±0.4)
          </button>
        )}
      </div>
    </div>
  );
}
