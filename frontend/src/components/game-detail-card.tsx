"use client";

import { Game } from "@/types/game";
import { ExternalLink, Pin, SlidersHorizontal } from "lucide-react";
import { ChangingText } from "./changing-text";
import { GameDescription } from "./game-description";
import { GameMetadata, formatPlayers } from "./game-metadata";
import { formatYear } from "@/lib/games";
import { SaveButton } from "./save-button";
import { BggLink } from "./tracked-links";

interface GameDetailCardProps {
  game: Game | null;
  /** The game's place in the list as shown, from 1. */
  position?: number;
  isPinned?: boolean;
  isShortlisted?: boolean;
  onUnpin?: () => void;
  onToggleShortlist?: (id: number) => void;
  onFindSimilar?: (game: Game) => void;
}

export function GameDetailCard({
  game,
  position,
  isPinned,
  isShortlisted,
  onUnpin,
  onToggleShortlist,
  onFindSimilar,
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

  const best = game.bestwith.length > 0 ? ` (best: ${game.bestwith.join(", ")})` : "";

  return (
    <div className="rounded-xl border bg-card shadow-xs p-4 sm:p-5 space-y-3.5">
      <div className="flex gap-4">
        {game.thumbnail && (
          <img
            src={game.thumbnail}
            alt="" // The name stands beside it
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover shrink-0 bg-muted shadow-2xs"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                translate="no"
                tabIndex={-1}
                className="font-display font-semibold text-lg leading-tight text-foreground truncate outline-none"
              >
                {game.name}
              </h3>
              <ChangingText as="p" className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                {`${formatYear(game.yearpublished)} · ${game.usersrated.toLocaleString()} ratings`}
              </ChangingText>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isPinned && onUnpin && (
                <button
                  type="button"
                  aria-pressed={true}
                  onClick={onUnpin}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full hover:bg-primary/15 cursor-pointer"
                  title="Unpin game"
                >
                  <Pin className="h-3 w-3" />
                  Pinned
                </button>
              )}
            </div>
          </div>

          <div key={game.id} className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
            <span className="px-2 py-0.5 rounded-md bg-muted font-mono tabular-nums">
              Rating <strong>{game.bayesaverage.toFixed(2)}</strong>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-muted font-mono tabular-nums">
              Weight <strong>{game.complexity.toFixed(2)}</strong>/5
            </span>
            <ChangingText className="px-2 py-0.5 rounded-md bg-primary/12 text-primary font-semibold tabular-nums">
              {`Goldilocks #${game.goldilocks_score}`}
            </ChangingText>
          </div>

          <ChangingText as="p" className="text-xs text-muted-foreground mt-2">
            {`${formatPlayers(game, false)}${best} · ${game.playing_time} min`}
          </ChangingText>
        </div>
      </div>

      <GameDescription key={game.id} gameId={game.id} className="line-clamp-5" />

      <GameMetadata game={game} showPlayersTime={false} />

      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
        <BggLink
          game={game}
          location="detail_card"
          position={position}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          View on BoardGameGeek
          <ExternalLink className="h-3.5 w-3.5" />
        </BggLink>

        {onToggleShortlist && (
          <SaveButton
            gameName={game.name}
            isSaved={Boolean(isShortlisted)}
            onToggle={() => onToggleShortlist(game.id)}
            className="py-1"
          />
        )}

        {onFindSimilar && (
          <button
            type="button"
            onClick={() => onFindSimilar(game)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Games like this
          </button>
        )}
      </div>
    </div>
  );
}
