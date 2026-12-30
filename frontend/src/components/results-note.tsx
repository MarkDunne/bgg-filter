"use client";

import type { Properties } from "posthog-js";
import { Filters, Game } from "@/types/game";
import { Button } from "@/components/ui/button";
import { SearchResult } from "@/lib/search-games";
import { ButtonText, ChangingText } from "./changing-text";

interface ResultsNoteProps {
  games: Game[];
  filters: Filters;
  /** What the search finds in the whole list, before the other filters. Null without a search. */
  search: SearchResult | null;
  /** The search covers the whole list, with the other filters off. */
  isSearchingAll: boolean;
  anchorGame: Game | null;
  /** The page's heading, once the filters no longer list what it promises. */
  leftPage: string | null;
  /** How the chosen categories and mechanics count together, after "games with". */
  chosenNames: string | null;
  /** How many games fit the filters, where the Goldilocks tier may hide some of them. */
  matchCount: number | null;
  totalCount: number;
  onChange: (patch: Partial<Filters>) => void;
  onClearSearch: () => void;
  onSearchEverything: () => void;
  /** Reports a change to the list, with the number of games it leaves. */
  onTrack: (event: string, properties: Properties) => void;
  onReset: () => void;
}

function NoteButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-primary underline underline-offset-2 hover:no-underline cursor-pointer"
    >
      <ButtonText>{children}</ButtonText>
    </button>
  );
}

/**
 * Says why the list holds what it holds, and offers the way out when that isn't what was meant.
 * "ph-mask" hides the visitor's own words in session replays.
 */
export function ResultsNote({
  games,
  filters,
  search,
  isSearchingAll,
  anchorGame,
  leftPage,
  chosenNames,
  matchCount,
  totalCount,
  onChange,
  onClearSearch,
  onSearchEverything,
  onTrack,
  onReset,
}: ResultsNoteProps) {
  const handleSearchEverything = (button: string) => {
    onSearchEverything();
    onTrack("search_widened", { button });
  };
  const handleBestOnly = (bestPlayersOnly: boolean) => {
    onChange({ bestPlayersOnly });
    onTrack("best_players_toggled", {
      best_only: bestPlayersOnly,
      player_count: filters.playerCount,
      method: "list_note",
    });
  };

  const query = filters.search.trim();
  const shownIds = new Set(games.map((game) => game.id));
  const hidden = search?.games.filter((game) => !shownIds.has(game.id)) ?? [];

  if (games.length === 0) {
    const [title, hint]: [React.ReactNode, string] = !search
      ? [
          "No board games match these filters",
          `${chosenNames ? `They ask for games with ${chosenNames}. ` : ""}Try turning one of them off.`,
        ]
      : hidden.length > 0 && !search.isGuess
        ? [`Your other filters hide “${hidden[0].name}”`, "It’s in the list, but it doesn’t fit them."]
        : [
            <span key="title">
              No game called “<span className="ph-mask">{query}</span>”
            </span>,
            `Check the spelling. We only list BoardGameGeek’s top ${totalCount.toLocaleString()} games, so it may not be among them.${hidden.length > 0 ? " Your other filters hide the closest names." : ""}`,
          ];
    return (
      <div role="status" className="rounded-xl border bg-card p-6 sm:p-10 text-center space-y-1.5">
        <p key={`${query} ${hidden[0]?.id}`} className="font-medium text-foreground">
          {title}
        </p>
        <ChangingText as="p" className="text-sm text-muted-foreground">
          {hint}
        </ChangingText>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {hidden.length > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() =>
                handleSearchEverything(search?.isGuess ? "show_closest_names" : "show_it_anyway")
              }
            >
              <ButtonText>
                {search?.isGuess ? "Show the closest names" : "Show it anyway"}
              </ButtonText>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={search ? onClearSearch : onReset}
          >
            <ButtonText>{search ? "Clear search" : "Reset filters"}</ButtonText>
          </Button>
        </div>
      </div>
    );
  }

  // The sentences run on, and a browser's translator can move words between them. So when one
  // changes, all of them get new elements. The buttons that stay after a press aren't part of it.
  const said = [query, hidden.length, chosenNames, leftPage, matchCount, games.length, anchorGame?.id];
  const textKey = [...said, isSearchingAll, filters.playerCount, filters.bestPlayersOnly].join("|");

  let note: React.ReactNode = null;
  if (search) {
    note = (
      <span key={textKey}>
        {search.isGuess && (
          <span>
            No title contains “<span className="ph-mask">{query}</span>”. These are the closest
            names.{" "}
          </span>
        )}
        {hidden.length > 0 && (
          <span>
            <span>
              {`Your other filters hide ${hidden[0].name}${hidden.length > 1 ? ` and ${hidden.length - 1} more` : ""}. `}
            </span>
            <NoteButton onClick={() => handleSearchEverything("search_all_games")}>
              Search all games
            </NoteButton>
          </span>
        )}
        {isSearchingAll && (
          <span>
            Searching all {totalCount.toLocaleString()} games. The other filters are off until you{" "}
            <NoteButton onClick={onClearSearch}>clear the search</NoteButton>.
          </span>
        )}
      </span>
    );
    if (!search.isGuess && !isSearchingAll && hidden.length === 0) return null;
  } else if (anchorGame) {
    note = (
      <span key={textKey}>
        {`The closest games to ${anchorGame.name}: they share mechanics or themes, and suit the same number of players.`}
      </span>
    );
  } else if (filters.playerCount !== null) {
    const players = filters.playerCount === 1 ? "1 player" : `${filters.playerCount} players`;
    note = filters.bestPlayersOnly ? (
      <>
        <span key={textKey}>{`Best with ${players}, by vote. `}</span>
        <NoteButton onClick={() => handleBestOnly(false)}>
          {`Add games that also play well with ${filters.playerCount}`}
        </NoteButton>
      </>
    ) : (
      <>
        <span key={textKey}>{`Games that play well with ${players}. `}</span>
        <NoteButton onClick={() => handleBestOnly(true)}>
          {`Only those voted best with ${filters.playerCount}`}
        </NoteButton>
      </>
    );
  }
  const isTierHiding = !search && matchCount !== null && matchCount > games.length;
  // A list of similar games already says what it is
  const hasLeftPage = !search && !anchorGame && leftPage !== null;
  const hasNames = !search && chosenNames !== null;
  if (!note && !isTierHiding && !hasLeftPage && !hasNames) return null;
  return (
    <p className="sm:px-1 pb-2.5 text-sm text-muted-foreground">
      {hasLeftPage && (
        <span key={`page ${textKey}`}>
          You changed this page’s own filter, so this is no longer the list of “{leftPage}”.{" "}
          <NoteButton onClick={onReset}>Bring it back</NoteButton>.{" "}
        </span>
      )}
      {hasNames && <span key={`names ${textKey}`}>{`Games with ${chosenNames}. `}</span>}
      {isTierHiding && (
        <span key={`tier ${textKey}`}>
          <span>
            {games.length === 1
              ? "The best rated for its weight. "
              : `The ${games.length} best rated for their weight. `}
          </span>
          <NoteButton
            onClick={() => {
              onChange({ paretoFilter: "all" });
              onTrack("filter_applied", {
                filter_type: "pareto",
                filter_value: "all",
                method: "list_note",
              });
            }}
          >
            {`Show all ${matchCount.toLocaleString()}`}
          </NoteButton>
          .{" "}
        </span>
      )}
      {note}
    </p>
  );
}
