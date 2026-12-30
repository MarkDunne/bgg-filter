"use client";

import {
  Suspense,
  useState,
  useMemo,
  useEffect,
  useLayoutEffect,
  useCallback,
  useDeferredValue,
  useRef,
} from "react";
import { flushSync } from "react-dom";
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
  appliedFilters,
  withChange,
  createDefaultFilters,
  effectiveTier,
  filterGames,
  filtersFromSearchParams,
  filtersToSearchParams,
  getComplexityBandForGame,
  hasActiveFilters,
  hasAttributeFilters,
  needsEveryName,
  parseShortlistParam,
  staysOnPage,
  withSearch,
} from "@/lib/filter-games";
import { describeNames } from "@/lib/active-filters";
import { createGameSearch } from "@/lib/search-games";
import { cn } from "@/lib/utils";
import { FilterControls } from "./filter-controls";
import { ShortlistBar } from "./shortlist-bar";
import { LazyScatterPlot } from "./lazy-scatter-plot";
import { GameTable } from "./game-table";
import { GameDetailCard } from "./game-detail-card";
import { ResultsNote } from "./results-note";
import { useGameSelection } from "@/hooks/use-game-selection";
import { useListTracking } from "@/hooks/use-list-tracking";
import { track } from "@/lib/analytics";

const SHORTLIST_STORAGE_KEY = "fmab_shortlist_v1";

/**
 * The list starts with this many games, in the served HTML too, and grows by as many at a time.
 * Drawing hundreds takes a slow phone over a second.
 */
const LIST_STEP = 30;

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
  /** The page's heading, which its own filters keep true. */
  pageTitle: string;
}

export function GameExplorer({ initialFilters, pageName = "home", pageTitle }: GameExplorerProps) {
  const games = ALL_GAMES;
  const categories = ALL_CATEGORIES;
  const mechanics = ALL_MECHANICS;
  const ratingBounds = RATING_BOUNDS;
  const maxRank = MAX_GOLDILOCKS_RANK;

  const defaults = useMemo<Filters>(
    () => ({ ...createDefaultFilters(ratingBounds), ...initialFilters }),
    [ratingBounds, initialFilters]
  );
  const unfiltered = useMemo<Filters>(
    () => ({ ...createDefaultFilters(ratingBounds), paretoFilter: defaults.paretoFilter }),
    [ratingBounds, defaults]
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

  // Drawing the list and the chart takes a slow phone a while. So the controls answer at once,
  // and the list follows. Whatever is drawn with the list must depend on `listed` alone.
  const latest = useMemo(
    () => ({ filters, shortlistOnly, isServedView }),
    [filters, shortlistOnly, isServedView]
  );
  const listed = useDeferredValue(latest);
  const listFilters = useMemo(
    () => appliedFilters(listed.filters, unfiltered),
    [listed.filters, unfiltered]
  );
  const shownFilters = appliedFilters(filters, unfiltered);

  // How far the visitor has gone down this list. Other filters make another list, from its top.
  const [extent, setExtent] = useState({ filters: listFilters, count: LIST_STEP });
  const drawnCount = extent.filters === listFilters ? extent.count : LIST_STEP;
  const drawAtLeast = useCallback(
    (count: number) =>
      setExtent({ filters: listFilters, count: Math.max(drawnCount, count) }),
    [listFilters, drawnCount]
  );
  const handleShowMore = useCallback(
    () => drawAtLeast(drawnCount + LIST_STEP),
    [drawAtLeast, drawnCount]
  );

  const resultsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tableBoxRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const isInDetailsByKey = useRef(false);
  const lastFocused = useRef<Element | null>(null);
  const knownAddress = useRef<string | null>(null);
  const linkedSearch = useRef("");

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
    linkedSearch.current = next.search.trim();
    if (shared.length > 0) track("shortlist_opened", { game_count: shared.length });
    setFilters(next);
    setShortlistIds(shared.length > 0 ? shared : readSavedShortlist());
    setShortlistOnly(shared.length > 0);
    setIsSharedView(shared.length > 0);
    setIsServedView(false);
  }, [defaults, ratingBounds, gamesById]);

  // Before anyone can click. AddressWatcher starts later, and then covers navigations.
  useLayoutEffect(handleAddress, [handleAddress]);

  // The right list is in, after a visit through a link with filters. It shows one frame after it
  // has taken its place, so that nobody sees it move there.
  useEffect(() => {
    if (listed.isServedView) return;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => delete document.documentElement.dataset.filteredLink)
    );
  }, [listed.isServedView]);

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
    (id: number, method: "bookmark" | "bar") => {
      updateShortlist((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
      const isAdding = !shortlistIds.includes(id);
      track("shortlist_toggled", {
        game_id: id,
        added: isAdding,
        shortlist_size: shortlistIds.length + (isAdding ? 1 : -1),
        method,
      });
    },
    [updateShortlist, shortlistIds]
  );

  const handleClearShortlist = useCallback(() => {
    if (isSharedView) {
      // Closes the friend's list, and brings back the visitor's own
      setIsSharedView(false);
      setShortlistOnly(false);
      setShortlistIds(readSavedShortlist());
    } else {
      updateShortlist(() => []);
      track("shortlist_toggled", { added: false, shortlist_size: 0, method: "clear" });
    }
    if (window.location.search.includes("shortlist=")) writeAddress(filters);
  }, [isSharedView, updateShortlist, writeAddress, filters]);

  /** The controls stay in view on phones, so a list can be replaced from far down it. */
  const showListStart = useCallback(() => {
    tableBoxRef.current?.scrollTo(0, 0); // The table scrolls on its own
    const results = resultsRef.current;
    if (!results) return;
    const covered = parseFloat(getComputedStyle(results).scrollMarginTop); // By the search bar
    if (results.getBoundingClientRect().top < covered) results.scrollIntoView();
  }, []);

  const handleShowResults = useCallback(() => {
    showListStart();
    resultsRef.current?.focus({ preventScroll: true });
  }, [showListStart]);

  const handleFilterChange = useCallback(
    (next: Filters) => {
      setFilters(next);
      showListStart();
      writeAddress(next, isSharedView && shortlistOnly ? shortlistIds : []);
    },
    [showListStart, writeAddress, isSharedView, shortlistOnly, shortlistIds]
  );

  const handleToggleShortlistOnly = useCallback(() => {
    const isOn = !shortlistOnly;
    setShortlistOnly(isOn);
    showListStart();
    writeAddress(filters, isSharedView && isOn ? shortlistIds : []);
  }, [showListStart, shortlistOnly, isSharedView, shortlistIds, filters, writeAddress]);

  const handleAnchorSelect = useCallback(
    (game: Game) => {
      setShortlistOnly(false);
      const next: Filters = {
        ...withSearch(listFilters, ""), // From a search of all games, all games are compared
        likeGameId: game.id,
        complexityRange: getComplexityBandForGame(game.complexity),
        sortBy: "similarity",
        sortOrder: "desc",
      };
      setFilters(next);
      writeAddress(next);
      // The button may be far down a list that is about to be replaced
      handleShowResults();
      track("weight_anchored_to_game", {
        game_id: game.id,
        game_name: game.name,
        complexity: game.complexity,
      });
    },
    [listFilters, writeAddress, handleShowResults]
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
    handleFilterChange({ ...filters, searchAll: true });
  }, [handleFilterChange, filters]);

  const handleReset = useCallback(() => {
    setShortlistOnly(false);
    if (isSharedView) {
      setIsSharedView(false);
      setShortlistIds(readSavedShortlist());
    }
    setFilters(defaults);
    showListStart();
    writeAddress(defaults);
    track("filters_reset");
  }, [showListStart, writeAddress, defaults, isSharedView]);

  const searchGames = useMemo(() => createGameSearch(games), [games]);
  const search = useMemo(
    () => (listFilters.search.trim() ? searchGames(listFilters.search) : null),
    [searchGames, listFilters.search]
  );
  const shortlistSet = useMemo(() => new Set(shortlistIds), [shortlistIds]);

  const shortlistedGames = useMemo(
    () => shortlistIds.map((id) => gamesById.get(id)).filter((g): g is Game => g !== undefined),
    [shortlistIds, gamesById]
  );

  const isRecalculated = useMemo(
    () => !listed.shortlistOnly && hasAttributeFilters(listFilters, ratingBounds),
    [listed.shortlistOnly, listFilters, ratingBounds]
  );

  const everyName = needsEveryName(listFilters, defaults);

  const displayedGames = useMemo(() => {
    if (listed.shortlistOnly) {
      return shortlistedGames;
    }
    return filterGames(games, listFilters, maxRank, isRecalculated, search?.games, everyName);
  }, [
    listed.shortlistOnly,
    shortlistedGames,
    games,
    listFilters,
    maxRank,
    isRecalculated,
    search,
    everyName,
  ]);

  /** How many games fit the filters that the visitor chose, before the tier hides some. */
  const matchCount = useMemo(
    () =>
      isRecalculated && effectiveTier(listFilters) === "pareto-and-near"
        ? filterGames(
            games,
            { ...listFilters, paretoFilter: "all" },
            maxRank,
            false,
            undefined,
            everyName
          ).length
        : null,
    [games, listFilters, maxRank, isRecalculated, everyName]
  );

  const {
    activeGameId,
    pinnedGame,
    mobileSelectedGame,
    setRowRef,
    focusRow,
    handleHover,
    handlePin,
    handleMobileClick,
    handleScatterClick,
  } = useGameSelection(displayedGames, tableBoxRef);

  const activeGame = useMemo(
    () => displayedGames.find((g) => g.id === activeGameId) ?? null,
    [displayedGames, activeGameId]
  );

  // The table's rows open by pointer. These two take the keyboard to the details, and back.
  const handleOpenDetails = useCallback(
    (id: number) => {
      flushSync(() => {
        handleHover(null); // The pointer may rest on another game
        handlePin(id);
      });
      detailsRef.current?.querySelector("h3")?.focus();
      isInDetailsByKey.current = true;
    },
    [handleHover, handlePin]
  );
  // Going there can scroll the page, which puts another game under a pointer that only rests there.
  const handlePointer = useCallback(
    (id: number | null) => {
      if (!detailsRef.current?.contains(document.activeElement)) isInDetailsByKey.current = false;
      if (!isInDetailsByKey.current) handleHover(id);
    },
    [handleHover]
  );
  const handleUnpin = () => {
    if (pinnedGame === null) return;
    const isByKey = document.activeElement?.matches(":focus-visible");
    flushSync(() => handlePin(pinnedGame));
    if (isByKey) focusRow(pinnedGame);
  };

  // Many buttons here go away when they are pressed, such as "Reset". The focus would go with them,
  // and leave the keyboard at the top of the page.
  useEffect(() => {
    if (document.activeElement !== document.body || !lastFocused.current) return;
    if (!lastFocused.current.isConnected) resultsRef.current?.focus({ preventScroll: true });
    lastFocused.current = null;
  });

  const handleDotClick = useCallback(
    (id: number) => {
      // The table scrolls to the game's row, which has to be there first. The cards on phones don't,
      // and drawing more of them would move the chart below them out of view.
      if (tableBoxRef.current) {
        flushSync(() => drawAtLeast(displayedGames.findIndex((g) => g.id === id) + 1));
      }
      handleScatterClick(id);
    },
    [drawAtLeast, displayedGames, handleScatterClick]
  );

  const isFiltered = useMemo(
    () => hasActiveFilters(filters, defaults) || shortlistOnly,
    [filters, defaults, shortlistOnly]
  );

  const trackChange = useListTracking({
    pageName,
    // Without anything in the address, the served list is already the right one
    isReady: !isServedView && (!isFiltered || listed === latest),
    isSettled: listed === latest,
    filters: listed.filters,
    defaults,
    search,
    linkedSearch,
    games: displayedGames,
    drawnCount,
    totalGames: games.length,
    listRef,
  });

  return (
    <div
      className="flex flex-col gap-2.5 sm:gap-4"
      onFocus={(event) => {
        lastFocused.current = event.target;
      }}
    >
      <Suspense fallback={null}>
        <AddressWatcher onAddress={handleAddress} />
      </Suspense>

      <section aria-label="Game Filters" className="max-sm:contents flex flex-col gap-3">
        <FilterControls
          games={games}
          searchGames={searchGames}
          isReady={!isServedView}
          filters={shownFilters}
          defaults={defaults}
          anchorGame={anchorGame}
          onAnchorSelect={handleAnchorSelect}
          onAnchorClear={handleAnchorClear}
          onSearch={(text) => handleFilterChange(withSearch(filters, text))}
          onChange={(next) => handleFilterChange(withChange(filters, shownFilters, next))}
          onReset={handleReset}
          onTrack={trackChange}
          onShowResults={handleShowResults}
          hasActive={isFiltered}
          isShortlistShown={shortlistOnly}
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
          onRemove={(id) => handleToggleShortlist(id, "bar")}
          onClear={handleClearShortlist}
        />
      </section>

      <section
        ref={resultsRef}
        tabIndex={-1}
        data-served-list
        aria-label="Game Results"
        className="outline-none grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        <div
          ref={listRef}
          className={cn(
            "lg:col-span-7",
            listed !== latest && "opacity-50 transition-opacity delay-200" // Only shows when it takes long
          )}
          aria-label="Game List"
          aria-busy={listed !== latest}
        >
          {!listed.shortlistOnly && (
            <ResultsNote
              games={displayedGames}
              filters={listFilters}
              search={search}
              isSearchingAll={listed.filters.searchAll}
              anchorGame={gamesById.get(listFilters.likeGameId ?? 0) ?? null}
              leftPage={staysOnPage(listFilters, defaults) ? null : pageTitle}
              chosenNames={describeNames(listFilters, defaults)}
              matchCount={matchCount}
              totalCount={games.length}
              onChange={(patch) => handleFilterChange({ ...filters, ...patch })}
              onClearSearch={() => handleFilterChange(withSearch(filters, ""))}
              onSearchEverything={handleSearchEverything}
              onTrack={trackChange}
              onReset={handleReset}
            />
          )}
          <GameTable
            key={listFilters.likeGameId} // Starts a list of similar games at its top
            games={displayedGames}
            drawnCount={drawnCount}
            onShowMore={handleShowMore}
            tableBoxRef={tableBoxRef}
            highlightedGame={activeGameId}
            pinnedGame={pinnedGame}
            mobileSelectedGame={mobileSelectedGame}
            shortlistSet={shortlistSet}
            onHover={handlePointer}
            onPin={handlePin}
            onOpenDetails={handleOpenDetails}
            onMobileClick={handleMobileClick}
            onToggleShortlist={(id) => handleToggleShortlist(id, "bookmark")}
            onFindSimilar={handleAnchorSelect}
            setRowRef={setRowRef}
          />
        </div>
        <aside
          className="lg:col-span-5 space-y-4 lg:sticky lg:top-4"
          aria-label="Game Visualization"
        >
          <LazyScatterPlot
            games={displayedGames}
            maxRank={maxRank}
            highlightedGame={activeGameId}
            onHover={handlePointer}
            onClick={handleDotClick}
          />
          <div ref={detailsRef} className="hidden sm:block">
            <GameDetailCard
              game={activeGame}
              position={activeGame ? displayedGames.indexOf(activeGame) + 1 : undefined}
              isPinned={pinnedGame !== null && activeGame?.id === pinnedGame}
              isShortlisted={activeGame !== null && shortlistSet.has(activeGame.id)}
              onUnpin={handleUnpin}
              onToggleShortlist={(id) => handleToggleShortlist(id, "bookmark")}
              onFindSimilar={handleAnchorSelect}
            />
          </div>
        </aside>
      </section>
    </div>
  );
}
