import { RefObject, useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { Properties } from "posthog-js";
import { Filters, Game } from "@/types/game";
import { track } from "@/lib/analytics";
import { changedFilters } from "@/lib/filter-games";
import { SearchResult, normalizeTitle } from "@/lib/search-games";
import { searchForEvent } from "@/lib/typed-text";

/** Long enough that a visitor has stopped typing. */
const SETTLED_MS = 800;
const MIN_SEARCH_LENGTH = 3;
export const TRACKED_DEPTHS = [10, 25, 50, 100];

interface ListTracking {
  pageName: string;
  /** False until `games` is what the page opens with, which the address can change. */
  isReady: boolean;
  /** False while the list is still to follow a change to the filters. */
  isSettled: boolean;
  /** Those that `games` was made with, as is `search`. */
  filters: Filters;
  defaults: Filters;
  search: SearchResult | null;
  /** The search that came with the address, which nobody typed here. */
  linkedSearch: RefObject<string>;
  /** The list as shown. */
  games: Game[];
  /** How many of `games` are on the page. It grows as the visitor goes down the list. */
  drawnCount: number;
  totalGames: number;
  /** Holds the list. Its games at TRACKED_DEPTHS have a `data-depth`. */
  listRef: RefObject<HTMLElement | null>;
}

/**
 * Reports what the visitor's list holds: when the page opens, when a search finds something or
 * nothing, and how far down it is read. Returns a `track` for events that change the list, which
 * waits for the change and adds the new `results_count`.
 */
export function useListTracking({
  pageName,
  isReady,
  isSettled,
  filters,
  defaults,
  search,
  linkedSearch,
  games,
  drawnCount,
  totalGames,
  listRef,
}: ListTracking) {
  const query = filters.search.trim();
  const isEmpty = games.length === 0;

  // With the search that made this list. The address may already hold the next one.
  const trackList = useEffectEvent((event: string, properties: Properties) => {
    track(event, { search_query: searchForEvent(query), ...properties });
  });

  const waiting = useRef<Array<[event: string, properties: Properties]>>([]);
  const trackChange = useCallback((event: string, properties: Properties = {}) => {
    waiting.current.push([event, properties]);
  }, []);
  // A layout effect runs in the same step as its draw. React may leave a normal one until just before
  // the next draw: that of a mouse moving over a game would then come after a press on a filter, take
  // the list for settled, and report the press with the number of games from before it.
  useLayoutEffect(() => {
    if (!isSettled) return;
    for (const [event, properties] of waiting.current.splice(0)) {
      trackList(event, { ...properties, results_count: games.length });
    }
  });

  const reportedPage = useRef("");
  const reportPage = useEffectEvent(() => {
    if (reportedPage.current === pageName) return;
    reportedPage.current = pageName;
    trackList("page_viewed", {
      page: pageName,
      page_type: pageName.split("_")[0],
      total_games: totalGames,
      results_count: games.length,
    });
  });
  useEffect(() => {
    if (isReady) reportPage();
  }, [isReady, pageName]);

  const reportSearch = useEffectEvent(() => {
    if (!search || query === linkedSearch.current) return;
    const title = normalizeTitle(query);
    const sameTitle = search.games.filter((game) => normalizeTitle(game.name) === title);
    if (query.length < MIN_SEARCH_LENGTH && sameTitle.length === 0) return; // "Go" is a game
    const shownIds = new Set(games.map((game) => game.id));
    trackList("search_performed", {
      results_count: games.length,
      title_found: !search.isGuess,
      exact_title_hidden: sameTitle.some((game) => !shownIds.has(game.id)),
    });
  });
  useEffect(() => {
    if (!query) return;
    const timer = window.setTimeout(reportSearch, SETTLED_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const isEmptyReported = useRef(false);
  const reportEmpty = useEffectEvent(() => {
    isEmptyReported.current = true;
    trackList("no_results_shown", {
      has_search: query !== "",
      active_filters: changedFilters(filters, defaults),
    });
  });
  useEffect(() => {
    if (!isEmpty) isEmptyReported.current = false;
    if (!isEmpty || isEmptyReported.current) return;
    const timer = window.setTimeout(reportEmpty, SETTLED_MS);
    return () => window.clearTimeout(timer);
  }, [isEmpty, query]);

  const reachedDepth = useRef(0);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        const depth = Number((target as HTMLElement).dataset.depth);
        if (!isIntersecting || depth <= reachedDepth.current) continue;
        // A visitor who jumps down the list has passed the ones before too
        for (const passed of TRACKED_DEPTHS) {
          if (passed > reachedDepth.current && passed <= depth) {
            trackList("list_depth_reached", { depth: passed });
          }
        }
        reachedDepth.current = depth;
      }
    });
    listRef.current
      ?.querySelectorAll("[data-depth]")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [listRef, games, drawnCount]); // Each change puts other games on the page

  return trackChange;
}
