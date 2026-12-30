"use client";

import { useState } from "react";
import { Game } from "@/types/game";
import { Button } from "@/components/ui/button";
import { Bookmark, Check, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { ButtonText } from "./changing-text";

interface ShortlistBarProps {
  games: Game[];
  shortlistOnly: boolean;
  isSharedView: boolean;
  onToggleShortlistOnly: () => void;
  onRemove: (id: number) => void;
  onClear: () => void;
}

export function ShortlistBar({
  games,
  shortlistOnly,
  isSharedView,
  onToggleShortlistOnly,
  onRemove,
  onClear,
}: ShortlistBarProps) {
  const [copied, setCopied] = useState(false);

  if (games.length === 0) return null;

  const handleCopyLink = async () => {
    const ids = games.map((g) => g.id).join(",");
    const url = `${window.location.origin}/?shortlist=${ids}`;
    let method = "copied";
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard is unavailable
      method = "prompt";
      window.prompt("Copy this link to share your list:", url);
    }
    track("shortlist_shared", { game_count: games.length, method });
  };

  // On phones it stays at the bottom of the screen, in one or two lines, and never moves the list.
  // There the names are left out: "Compare" shows the games, each with its own save button.
  return (
    <div className="max-sm:order-last max-sm:sticky bottom-2 max-sm:z-20 max-sm:shadow-md rounded-xl border border-primary/25 bg-accent sm:bg-accent/45 px-3.5 py-2.5 max-sm:py-1.5 flex flex-wrap items-center gap-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground shrink-0">
        <Bookmark className="h-3.5 w-3.5 text-primary fill-primary" />
        <span key={`${isSharedView} ${games.length}`}>
          <span>{isSharedView ? "Shared list" : "Saved"}</span>
          {!isSharedView && <span className="max-sm:hidden"> for game night</span>}
          <span>{` (${games.length})`}</span>
        </span>
      </div>

      <div className="max-sm:hidden flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
        {games.map((game) => (
          <span
            key={game.id}
            className="inline-flex items-center gap-1 text-xs bg-card border border-border/80 rounded-full px-2.5 py-0.5 max-w-[190px]"
          >
            <span translate="no" className="truncate">
              {game.name}
            </span>
            <button
              type="button"
              onClick={() => onRemove(game.id)}
              aria-label={`Take ${game.name} off the list`}
              className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      {/* With large text they slide sideways: in more lines, the bar would cover half the screen */}
      <div className="flex items-center gap-1.5 ml-auto shrink-0 max-[20rem]:shrink max-[20rem]:overflow-x-auto">
        <Button
          type="button"
          size="sm"
          variant={shortlistOnly ? "default" : "outline"}
          onClick={onToggleShortlistOnly}
          className={cn("h-7 max-sm:h-9 gap-1 px-2.5 text-xs", !shortlistOnly && "bg-card")}
        >
          <ButtonText>{shortlistOnly ? "Show all games" : "Compare"}</ButtonText>
          {!shortlistOnly && <span className="max-sm:hidden"> them</span>}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCopyLink}
          className="h-7 max-sm:h-9 gap-1 px-2.5 text-xs bg-card"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 mr-1 text-primary" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="h-3 w-3 mr-1" />
              <ButtonText>Share</ButtonText>
              <span className="max-sm:hidden">link</span>
            </>
          )}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onClear}
          className="h-7 max-sm:h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <ButtonText>{isSharedView ? "Close" : "Clear"}</ButtonText>
        </Button>
      </div>
    </div>
  );
}
