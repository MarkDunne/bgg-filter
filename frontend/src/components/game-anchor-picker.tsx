"use client";

import { useState, useMemo } from "react";
import { Game } from "@/types/game";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SlidersHorizontal, X } from "lucide-react";

interface GameAnchorPickerProps {
  games: Game[];
  anchorGame: Game | null;
  onSelect: (game: Game) => void;
  onClear: () => void;
}

export function GameAnchorPicker({
  games,
  anchorGame,
  onSelect,
  onClear,
}: GameAnchorPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  // Show top 25 matching games so Command stays instant with 1,000 games
  const visibleGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return games.slice(0, 25);
    return games.filter((g) => g.name.toLowerCase().includes(q)).slice(0, 25);
  }, [games, query]);

  if (anchorGame) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs bg-primary/10 text-primary font-medium px-2.5 py-1 rounded-full shrink-0 max-w-[230px]">
        <span className="truncate">
          Like {anchorGame.name} ({anchorGame.complexity.toFixed(1)})
        </span>
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear matched game"
          className="hover:text-foreground shrink-0 cursor-pointer"
        >
          <X className="h-3 w-3" />
        </button>
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-xs font-normal text-muted-foreground hover:text-foreground shrink-0 bg-background/60"
        >
          <SlidersHorizontal className="h-3 w-3 mr-1.5" />
          Match a game…
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[290px] p-0" align="end">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Type a game you know…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>No games found.</CommandEmpty>
            <CommandGroup className="max-h-[240px] overflow-auto">
              {visibleGames.map((game) => (
                <CommandItem
                  key={game.id}
                  value={String(game.id)}
                  onSelect={() => {
                    onSelect(game);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate text-sm">{game.name}</span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                    {game.complexity.toFixed(2)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
