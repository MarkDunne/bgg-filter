"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Game, Filters } from "@/types/game";
import {
  createDefaultFilters,
  createGameSearchIndex,
  filterGames,
  filtersFromSearchParams,
  filtersToSearchParams,
  hasActiveFilters,
} from "@/lib/filter-games";
import { FilterControls } from "./filter-controls";
import { ScatterPlot } from "./scatter-plot";
import { GameTable } from "./game-table";
import { GameDetailCard } from "./game-detail-card";
import { useGameSelection } from "@/hooks/use-game-selection";
import posthog from "posthog-js";

interface GameExplorerProps {
  games: Game[];
  categories: string[];
  mechanics: string[];
  ratingBounds: [number, number];
  maxRank: number;
  initialFilters?: Partial<Filters>;
  syncUrl?: boolean;
  pageName?: string;
}

export function GameExplorer({
  games,
  categories,
  mechanics,
  ratingBounds,
  maxRank,
  initialFilters,
  syncUrl = false,
  pageName = "home",
}: GameExplorerProps) {
  const searchParams = useSearchParams();

  const defaults = useMemo<Filters>(
    () => ({ ...createDefaultFilters(ratingBounds), ...initialFilters }),
    [ratingBounds, initialFilters]
  );

  const [filters, setFilters] = useState<Filters>(() =>
    syncUrl && searchParams.toString()
      ? filtersFromSearchParams(new URLSearchParams(searchParams.toString()), defaults)
      : defaults
  );

  // Keep URL in sync cleanly without triggering Next.js navigation reloads
  const handleFilterChange = useCallback(
    (next: Filters) => {
      setFilters(next);
      if (syncUrl && typeof window !== "undefined") {
        const params = filtersToSearchParams(next, defaults);
        const query = params.toString();
        const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
        window.history.replaceState(null, "", url);
      }
    },
    [syncUrl, defaults]
  );

  const handleReset = useCallback(() => {
    handleFilterChange(defaults);
  }, [handleFilterChange, defaults]);

  useEffect(() => {
    posthog.capture("page_viewed", {
      page: pageName,
      total_games: games.length,
    });
  }, [pageName, games.length]);

  const fuseIndex = useMemo(() => createGameSearchIndex(games), [games]);

  const filteredGames = useMemo(
    () => filterGames(games, filters, maxRank, fuseIndex),
    [games, filters, maxRank, fuseIndex]
  );

  const {
    activeGameId,
    pinnedGame,
    mobileSelectedGame,
    setRowRef,
    handleHover,
    handlePin,
    handleMobileClick,
    handleScatterClick,
  } = useGameSelection();

  const activeGame = useMemo(
    () => filteredGames.find((g) => g.id === activeGameId) ?? null,
    [filteredGames, activeGameId]
  );

  const isFiltered = useMemo(() => hasActiveFilters(filters, defaults), [filters, defaults]);

  return (
    <div className="space-y-4">
      <section aria-label="Game Filters">
        <FilterControls
          filters={filters}
          defaults={defaults}
          onChange={handleFilterChange}
          onReset={handleReset}
          hasActive={isFiltered}
          categories={categories}
          mechanics={mechanics}
          ratingBounds={ratingBounds}
          gameCount={filteredGames.length}
          totalCount={games.length}
        />
      </section>

      <section aria-label="Game Results" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7" aria-label="Game List">
          <GameTable
            games={filteredGames}
            highlightedGame={activeGameId}
            pinnedGame={pinnedGame}
            mobileSelectedGame={mobileSelectedGame}
            onHover={handleHover}
            onPin={handlePin}
            onMobileClick={handleMobileClick}
            setRowRef={setRowRef}
          />
        </div>
        <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-4" aria-label="Game Visualization">
          <ScatterPlot
            games={filteredGames}
            maxRank={maxRank}
            highlightedGame={activeGameId}
            onHover={handleHover}
            onClick={handleScatterClick}
          />
          <div className="hidden sm:block">
            <GameDetailCard
              game={activeGame}
              isPinned={pinnedGame !== null && activeGame?.id === pinnedGame}
              onUnpin={() => pinnedGame !== null && handlePin(pinnedGame)}
            />
          </div>
        </aside>
      </section>
    </div>
  );
}
