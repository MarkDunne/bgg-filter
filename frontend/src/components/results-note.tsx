"use client";

import { Filters, Game } from "@/types/game";
import { Button } from "@/components/ui/button";
import { SearchResult } from "@/lib/search-games";

interface ResultsNoteProps {
  games: Game[];
  filters: Filters;
  /** What the search finds in the whole list, before the other filters. Null without a search. */
  search: SearchResult | null;
  anchorGame: Game | null;
  totalCount: number;
  onChange: (filters: Filters) => void;
  onSearchEverything: () => void;
  onReset: () => void;
}

function NoteButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-primary underline underline-offset-2 hover:no-underline cursor-pointer"
    >
      {children}
    </button>
  );
}

/** Says why the list holds what it holds, and offers the way out when that isn't what was meant. */
export function ResultsNote({
  games,
  filters,
  search,
  anchorGame,
  totalCount,
  onChange,
  onSearchEverything,
  onReset,
}: ResultsNoteProps) {
  const query = filters.search.trim();
  const shownIds = new Set(games.map((game) => game.id));
  const hidden = search?.games.filter((game) => !shownIds.has(game.id)) ?? [];

  if (games.length === 0) {
    const [title, hint] = !search
      ? ["No board games match these filters", "Try turning one of them off."]
      : hidden.length > 0 && !search.isGuess
        ? [`Your other filters hide “${hidden[0].name}”`, "It’s in the list, but it doesn’t fit them."]
        : [
            `No game called “${query}”`,
            `Check the spelling. We only list BoardGameGeek’s top ${totalCount.toLocaleString()} games, so it may not be among them.${hidden.length > 0 ? " Your other filters hide the closest names." : ""}`,
          ];
    return (
      <div role="status" className="rounded-xl border bg-card p-10 text-center space-y-1.5">
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{hint}</p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {hidden.length > 0 && (
            <Button type="button" size="sm" onClick={onSearchEverything}>
              {search?.isGuess ? "Show the closest names" : "Show it anyway"}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={search ? () => onChange({ ...filters, search: "" }) : onReset}
          >
            {search ? "Clear search" : "Reset filters"}
          </Button>
        </div>
      </div>
    );
  }

  let note: React.ReactNode = null;
  if (search) {
    note = (
      <>
        {search.isGuess && <>No title contains “{query}”. These are the closest names. </>}
        {hidden.length > 0 && (
          <>
            Your other filters hide {hidden[0].name}
            {hidden.length > 1 && ` and ${hidden.length - 1} more`}.{" "}
            <NoteButton onClick={onSearchEverything}>Search all games</NoteButton>
          </>
        )}
      </>
    );
    if (!search.isGuess && hidden.length === 0) return null;
  } else if (anchorGame) {
    note = `The closest games to ${anchorGame.name}: they share mechanics or themes, and suit the same number of players.`;
  } else if (filters.playerCount !== null) {
    const players = filters.playerCount === 1 ? "1 player" : `${filters.playerCount} players`;
    note = filters.bestPlayersOnly ? (
      <>
        Voted best with {players}.{" "}
        <NoteButton onClick={() => onChange({ ...filters, bestPlayersOnly: false })}>
          Add games that also play well with {filters.playerCount}
        </NoteButton>
      </>
    ) : (
      <>
        Games that play well with {players}.{" "}
        <NoteButton onClick={() => onChange({ ...filters, bestPlayersOnly: true })}>
          Only those voted best with {filters.playerCount}
        </NoteButton>
      </>
    );
  }
  return note && <p className="px-1 pb-2.5 text-sm text-muted-foreground">{note}</p>;
}
