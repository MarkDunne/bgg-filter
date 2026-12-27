"use client";

import { Suspense, useState, useMemo, useEffect, useLayoutEffect, useCallback, useRef } from "react";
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
  filterGames,
  filtersFromSearchParams,
  filtersToSearchParams,
  getComplexityBandForGame,
  hasActiveFilters,
  hasAttributeFilters,
  parseShortlistParam,
} from "@/lib/filter-games";
import { createGameSearch } from "@/lib/search-games";
import { FilterControls } from "./filter-controls";
import { ShortlistBar } from "./shortlist-bar";
import { ScatterPlot } from "./scatter-plot";
import { GameTable } from "./game-table";
import { GameDetailCard } from "./game-detail-card";
import { ResultsNote } from "./results-note";
import { useGameSelection } from "@/hooks/use-game-selection";
import posthog from "posthog-js";

const SHORTLIST_STORAGE_KEY = "fmab_shortlist_v1";

/** The served HTML holds this many games, and the browser adds the rest. Each adds about 5 KB of HTML. */
const SERVED_GAMES = 30;

function readSavedShortlist(): number[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SHORTLIST_STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

/**
 * Reports the address when the page opens and whenever Next.js moves to another one. It renders
 * nothing and has a Suspense boundary to itself, because useSearchParams keeps everything inside
 * the nearest boundary out of the served HTML, which has to hold the games.
 */
function AddressWatcher({ onAddress }: { onAddress: () => void }) {
  const searchParams = useSearchParams();
  useEffect(onAddress, [searchParams, onAddress]);
  return null;
}

interface GameExplorerProps {
  initialFilters?: Partial<Filters>;
  pageName?: string;
}

export function GameExplorer({ initialFilters, pageName = "home" }: GameExplorerProps) {
  const games = ALL_GAMES;
  const categories = ALL_CATEGORIES;
  const mechanics = ALL_MECHANICS;
  const ratingBounds = RATING_BOUNDS;
  const maxRank = MAX_GOLDILOCKS_RANK;

  const defaults = useMemo<Filters>(
    () => ({ ...createDefaultFilters(ratingBounds), ...initialFilters }),
    [ratingBounds, initialFilters]
  );
  const gamesById = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);

  // The server knows neither the address's filters nor the saved shortlist, so the first render
  // has the page's own list, and handleAddress brings in the rest
  const [filters, setFilters] = useState<Filters>(defaults);
  const [shortlistIds, setShortlistIds] = useState<number[]>([]);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [isSharedView, setIsSharedView] = useState(false);
  const [isServedView, setIsServedView] = useState(true);
  const anchorGame = filters.likeGameId ? gamesById.get(filters.likeGameId) ?? null : null;
  const resultsRef = useRef<HTMLElement>(null);
  const knownAddress = useRef<string | null>(null);

  const handleAddress = useCallback(() => {
    const query = window.location.search;
    if (query === knownAddress.current) return; // We wrote it ourselves
    knownAddress.current = query;

    const params = new URLSearchParams(query);
    const next = filtersFromSearchParams(params, defaults, ratingBounds);
    if (next.likeGameId !== null && !gamesById.has(next.likeGameId)) {
      next.likeGameId = null; // It has left the list since the link was made
      next.sortBy = defaults.sortBy;
    }
    const shared = parseShortlistParam(params).filter((id) => gamesById.has(id));
    setFilters(next);
    setShortlistIds(shared.length > 0 ? shared : readSavedShortlist());
    setShortlistOnly(shared.length > 0);
    setIsSharedView(shared.length > 0);
    setIsServedView(false);
  }, [defaults, ratingBounds, gamesById]);

  // Before anyone can click. AddressWatcher starts later, and then covers navigations. The rule
  // guards against needless renders, but only the browser knows the address and the shortlist.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useLayoutEffect(handleAddress, [handleAddress]);

  /** Keeps the filters in the address, for a reload or a shared link, without a navigation. */
  const writeAddress = useCallback(
    (next: Filters, sharedIds: number[] = []) => {
      const params = filtersToSearchParams(next, defaults);
      if (sharedIds.length > 0) params.set("shortlist", sharedIds.join(","));
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        query ? `${window.location.pathname}?${query}` : window.location.pathname
      );
      knownAddress.current = window.location.search;
    },
    [defaults]
  );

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
    setIsSharedView(false);
    if (window.location.search.includes("shortlist=")) writeAddress(filters);
  }, [updateShortlist, writeAddress, filters]);

  const handleFilterChange = useCallback(
    (next: Filters) => {
      setFilters(next);
      writeAddress(next, isSharedView && shortlistOnly ? shortlistIds : []);
    },
    [writeAddress, isSharedView, shortlistOnly, shortlistIds]
  );

  const handleToggleShortlistOnly = useCallback(() => {
    const isOn = !shortlistOnly;
    setShortlistOnly(isOn);
    writeAddress(filters, isSharedView && isOn ? shortlistIds : []);
  }, [shortlistOnly, isSharedView, shortlistIds, filters, writeAddress]);

  const handleAnchorSelect = useCallback(
    (game: Game) => {
      setShortlistOnly(false);
      const next: Filters = {
        ...filters,
        search: "",
        likeGameId: game.id,
        complexityRange: getComplexityBandForGame(game.complexity),
        sortBy: "similarity",
        sortOrder: "desc",
      };
      setFilters(next);
      writeAddress(next);
      // The button may be far down a list that is about to be replaced
      const results = resultsRef.current;
      if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
      results?.focus({ preventScroll: true });
      posthog.capture("weight_anchored_to_game", {
        game_id: game.id,
        game_name: game.name,
        complexity: game.complexity,
      });
    },
    [filters, writeAddress]
  );

  const handleAnchorClear = useCallback(() => {
    // Takes back what handleAnchorSelect set, except where the visitor has changed it since
    const band = anchorGame && getComplexityBandForGame(anchorGame.complexity);
    const hasBand = band?.join() === filters.complexityRange.join();
    const hasSort = filters.sortBy === "similarity";
    handleFilterChange({
      ...filters,
      likeGameId: null,
      complexityRange: hasBand ? defaults.complexityRange : filters.complexityRange,
      sortBy: hasSort ? defaults.sortBy : filters.sortBy,
      sortOrder: hasSort ? defaults.sortOrder : filters.sortOrder,
    });
  }, [anchorGame, filters, defaults, handleFilterChange]);

  const handleSearchEverything = useCallback(() => {
    handleFilterChange({
      ...createDefaultFilters(ratingBounds),
      paretoFilter: defaults.paretoFilter,
      search: filters.search,
    });
  }, [handleFilterChange, ratingBounds, defaults, filters.search]);

  const handleReset = useCallback(() => {
    setShortlistOnly(false);
    if (isSharedView) {
      setIsSharedView(false);
      setShortlistIds(readSavedShortlist());
    }
    setFilters(defaults);
    writeAddress(defaults);
  }, [writeAddress, defaults, isSharedView]);

  useEffect(() => {
    posthog.capture("page_viewed", {
      page: pageName,
      total_games: games.length,
    });
  }, [pageName, games.length]);

  const searchGames = useMemo(() => createGameSearch(games), [games]);
  const search = useMemo(
    () => (filters.search.trim() ? searchGames(filters.search) : null),
    [searchGames, filters.search]
  );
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
    return filterGames(games, filters, maxRank, isRecalculated, search?.games);
  }, [shortlistOnly, shortlistedGames, games, filters, maxRank, isRecalculated, search]);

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

  const isFiltered = useMemo(
    () => hasActiveFilters(filters, defaults) || shortlistOnly,
    [filters, defaults, shortlistOnly]
  );

  return (
    <div className="space-y-4">
      <Suspense fallback={null}>
        <AddressWatcher onAddress={handleAddress} />
      </Suspense>

      <section aria-label="Game Filters" className="space-y-3">
        <FilterControls
          games={games}
          searchGames={searchGames}
          isReady={!isServedView}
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
          onToggleShortlistOnly={handleToggleShortlistOnly}
          onRemove={(id) => updateShortlist((prev) => prev.filter((item) => item !== id))}
          onClear={handleClearShortlist}
        />
      </section>

      <section
        ref={resultsRef}
        tabIndex={-1}
        aria-label="Game Results"
        className="outline-none grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        <div className="lg:col-span-7" aria-label="Game List">
          {!shortlistOnly && (
            <ResultsNote
              games={displayedGames}
              filters={filters}
              search={search}
              anchorGame={anchorGame}
              totalCount={games.length}
              onChange={handleFilterChange}
              onSearchEverything={handleSearchEverything}
              onReset={handleReset}
            />
          )}
          <GameTable
            key={filters.likeGameId} // Starts a list of similar games at its top
            games={isServedView ? displayedGames.slice(0, SERVED_GAMES) : displayedGames}
            highlightedGame={activeGameId}
            pinnedGame={pinnedGame}
            mobileSelectedGame={mobileSelectedGame}
            shortlistSet={shortlistSet}
            onHover={handleHover}
            onPin={handlePin}
            onMobileClick={handleMobileClick}
            onToggleShortlist={handleToggleShortlist}
            onFindSimilar={handleAnchorSelect}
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
              onFindSimilar={handleAnchorSelect}
            />
          </div>
        </aside>
      </section>
    </div>
  );
}
