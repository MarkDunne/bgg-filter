"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Game, Filters } from "@/types/game";
import {
  ALL_GAMES,
  ALL_CATEGORIES,
  ALL_MECHANICS,
  RATING_BOUNDS,
  MAX_GOLDILOCKS_RANK,
} from "@/lib/games";
import {
  createDefaultFilters,
  createGameSearchIndex,
  filterGames,
  filtersFromSearchParams,
  filtersToSearchParams,
  getComplexityBandForGame,
  hasActiveFilters,
  hasAttributeFilters,
  parseShortlistParam,
} from "@/lib/filter-games";
import { FilterControls } from "./filter-controls";
import { ShortlistBar } from "./shortlist-bar";
import { ScatterPlot } from "./scatter-plot";
import { GameTable } from "./game-table";
import { GameDetailCard } from "./game-detail-card";
import { useGameSelection } from "@/hooks/use-game-selection";
import posthog from "posthog-js";

const SHORTLIST_STORAGE_KEY = "fmab_shortlist_v1";

interface GameExplorerProps {
  initialFilters?: Partial<Filters>;
  syncUrl?: boolean;
  pageName?: string;
}

export function GameExplorer({
  initialFilters,
  syncUrl = false,
  pageName = "home",
}: GameExplorerProps) {
  const games = ALL_GAMES;
  const categories = ALL_CATEGORIES;
  const mechanics = ALL_MECHANICS;
  const ratingBounds = RATING_BOUNDS;
  const maxRank = MAX_GOLDILOCKS_RANK;
  const searchParams = useSearchParams();
  const urlShortlist = useMemo(
    () => parseShortlistParam(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  const defaults = useMemo<Filters>(
    () => ({ ...createDefaultFilters(ratingBounds), ...initialFilters }),
    [ratingBounds, initialFilters]
  );

  const [filters, setFilters] = useState<Filters>(() =>
    syncUrl && searchParams.toString()
      ? filtersFromSearchParams(new URLSearchParams(searchParams.toString()), defaults)
      : defaults
  );

  const [anchorGameId, setAnchorGameId] = useState<number | null>(null);
  const [shortlistIds, setShortlistIds] = useState<number[]>(() => {
    if (urlShortlist.length > 0) return urlShortlist;
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(window.localStorage.getItem(SHORTLIST_STORAGE_KEY) ?? "[]");
      return Array.isArray(saved) ? saved.filter((n) => typeof n === "number") : [];
    } catch {
      return [];
    }
  });
  const [shortlistOnly, setShortlistOnly] = useState<boolean>(() => urlShortlist.length > 0);
  const isSharedView = urlShortlist.length > 0;

  // Persist user's own shortlist (don't overwrite localStorage when merely opening someone's shared link unless they edit it)
  const updateShortlist = useCallback((updater: (prev: number[]) => number[]) => {
    setShortlistIds((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      if (next.length === 0) setShortlistOnly(false);
      return next;
    });
  }, []);

  const handleToggleShortlist = useCallback(
    (id: number) => {
      updateShortlist((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
      posthog.capture("shortlist_toggled", { game_id: id });
    },
    [updateShortlist]
  );

  const handleClearShortlist = useCallback(() => {
    updateShortlist(() => []);
    if (syncUrl && typeof window !== "undefined" && window.location.search.includes("shortlist=")) {
      const params = filtersToSearchParams(filters, defaults);
      const q = params.toString();
      window.history.replaceState(null, "", q ? `${window.location.pathname}?${q}` : window.location.pathname);
    }
  }, [updateShortlist, syncUrl, filters, defaults]);

  // Keep URL in sync cleanly without triggering Next.js navigation reloads
  const handleFilterChange = useCallback(
    (next: Filters) => {
      setFilters(next);
      // Clear matched-game chip if user manually changed complexity range
      if (
        next.complexityRange[0] !== filters.complexityRange[0] ||
        next.complexityRange[1] !== filters.complexityRange[1]
      ) {
        setAnchorGameId(null);
      }
      if (syncUrl && typeof window !== "undefined") {
        const params = filtersToSearchParams(next, defaults);
        if (shortlistOnly && shortlistIds.length > 0) {
          params.set("shortlist", shortlistIds.join(","));
        }
        const query = params.toString();
        const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
        window.history.replaceState(null, "", url);
      }
    },
    [syncUrl, defaults, filters.complexityRange, shortlistOnly, shortlistIds]
  );

  const handleAnchorSelect = useCallback(
    (game: Game) => {
      const band = getComplexityBandForGame(game.complexity, 0.4);
      setAnchorGameId(game.id);
      const next: Filters = { ...filters, complexityRange: band };
      setFilters(next);
      if (syncUrl && typeof window !== "undefined") {
        const params = filtersToSearchParams(next, defaults);
        const query = params.toString();
        window.history.replaceState(
          null,
          "",
          query ? `${window.location.pathname}?${query}` : window.location.pathname
        );
      }
      posthog.capture("weight_anchored_to_game", {
        game_id: game.id,
        game_name: game.name,
        complexity: game.complexity,
      });
    },
    [filters, syncUrl, defaults]
  );

  const handleAnchorClear = useCallback(() => {
    setAnchorGameId(null);
    handleFilterChange({ ...filters, complexityRange: defaults.complexityRange });
  }, [filters, defaults.complexityRange, handleFilterChange]);

  const handleReset = useCallback(() => {
    setAnchorGameId(null);
    setShortlistOnly(false);
    handleFilterChange(defaults);
  }, [handleFilterChange, defaults]);

  useEffect(() => {
    posthog.capture("page_viewed", {
      page: pageName,
      total_games: games.length,
    });
  }, [pageName, games.length]);

  const gamesById = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);
  const fuseIndex = useMemo(() => createGameSearchIndex(games), [games]);
  const shortlistSet = useMemo(() => new Set(shortlistIds), [shortlistIds]);

  const shortlistedGames = useMemo(
    () => shortlistIds.map((id) => gamesById.get(id)).filter((g): g is Game => g !== undefined),
    [shortlistIds, gamesById]
  );

  const isRecalculated = useMemo(
    () => !shortlistOnly && hasAttributeFilters(filters, ratingBounds),
    [shortlistOnly, filters, ratingBounds]
  );

  const displayedGames = useMemo(() => {
    if (shortlistOnly) {
      return shortlistedGames;
    }
    return filterGames(games, filters, maxRank, fuseIndex, isRecalculated);
  }, [shortlistOnly, shortlistedGames, games, filters, maxRank, fuseIndex, isRecalculated]);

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
    () => displayedGames.find((g) => g.id === activeGameId) ?? null,
    [displayedGames, activeGameId]
  );

  const anchorGame = anchorGameId ? gamesById.get(anchorGameId) ?? null : null;
  const isFiltered = useMemo(
    () => hasActiveFilters(filters, defaults) || shortlistOnly,
    [filters, defaults, shortlistOnly]
  );

  return (
    <div className="space-y-4">
      <section aria-label="Game Filters" className="space-y-3">
        <FilterControls
          games={games}
          filters={filters}
          defaults={defaults}
          anchorGame={anchorGame}
          onAnchorSelect={handleAnchorSelect}
          onAnchorClear={handleAnchorClear}
          onChange={handleFilterChange}
          onReset={handleReset}
          hasActive={isFiltered}
          isRecalculated={isRecalculated}
          categories={categories}
          mechanics={mechanics}
          ratingBounds={ratingBounds}
          gameCount={displayedGames.length}
          totalCount={games.length}
        />

        <ShortlistBar
          games={shortlistedGames}
          shortlistOnly={shortlistOnly}
          isSharedView={isSharedView}
          onToggleShortlistOnly={() => setShortlistOnly((v) => !v)}
          onRemove={(id) => updateShortlist((prev) => prev.filter((item) => item !== id))}
          onClear={handleClearShortlist}
        />
      </section>

      <section
        aria-label="Game Results"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        <div className="lg:col-span-7" aria-label="Game List">
          <GameTable
            games={displayedGames}
            highlightedGame={activeGameId}
            pinnedGame={pinnedGame}
            mobileSelectedGame={mobileSelectedGame}
            shortlistSet={shortlistSet}
            onHover={handleHover}
            onPin={handlePin}
            onMobileClick={handleMobileClick}
            onToggleShortlist={handleToggleShortlist}
            onMatchWeight={handleAnchorSelect}
            setRowRef={setRowRef}
          />
        </div>
        <aside
          className="lg:col-span-5 space-y-4 lg:sticky lg:top-4"
          aria-label="Game Visualization"
        >
          <ScatterPlot
            games={displayedGames}
            maxRank={maxRank}
            highlightedGame={activeGameId}
            onHover={handleHover}
            onClick={handleScatterClick}
          />
          <div className="hidden sm:block">
            <GameDetailCard
              game={activeGame}
              isPinned={pinnedGame !== null && activeGame?.id === pinnedGame}
              isShortlisted={activeGame !== null && shortlistSet.has(activeGame.id)}
              onUnpin={() => pinnedGame !== null && handlePin(pinnedGame)}
              onToggleShortlist={handleToggleShortlist}
              onMatchWeight={handleAnchorSelect}
            />
          </div>
        </aside>
      </section>
    </div>
  );
}
