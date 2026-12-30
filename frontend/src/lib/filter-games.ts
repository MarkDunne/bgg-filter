import type { Game, Filters, ParetoFilter, SortBy, SortOrder, YearFilter } from "@/types/game";
import { hasMechanic } from "./cooperative.ts";
import { findSimilarGames } from "./similar-games.ts";

const VALID_PARETO = new Set<ParetoFilter>(["all", "pareto-and-near", "pareto-only"]);
const VALID_SORT_BY = new Set<SortBy>(["pareto", "bayesaverage", "complexity", "yearpublished", "similarity"]);
const VALID_SORT_ORDER = new Set<SortOrder>(["asc", "desc"]);
export const VALID_PLAY_TIMES = [30, 60, 90, 120, 180] as const;

export const YEAR_FILTER_OPTIONS: Array<{ value: YearFilter; label: string }> = [
  { value: "any", label: "Any year" },
  { value: "2024+", label: "2024 – present" },
  { value: "2022+", label: "2022 – present" },
  { value: "2020+", label: "2020s (2020+)" },
  { value: "2015+", label: "Modern (2015+)" },
  { value: "2010-2019", label: "2010 – 2019" },
  { value: "2000-2009", label: "2000 – 2009" },
  { value: "pre-2000", label: "Classics (pre-2000)" },
];

const VALID_YEAR_FILTERS = new Set<YearFilter>(YEAR_FILTER_OPTIONS.map((o) => o.value));

function matchesYearFilter(year: number, filter: YearFilter): boolean {
  switch (filter) {
    case "any":
      return true;
    case "2024+":
      return year >= 2024;
    case "2022+":
      return year >= 2022;
    case "2020+":
      return year >= 2020;
    case "2015+":
      return year >= 2015;
    case "2010-2019":
      return year >= 2010 && year <= 2019;
    case "2000-2009":
      return year >= 2000 && year <= 2009;
    case "pre-2000":
      return year < 2000;
  }
}

export function createDefaultFilters(ratingRange: [number, number]): Filters {
  return {
    search: "",
    searchAll: false,
    paretoFilter: "pareto-and-near",
    complexityRange: [1, 5],
    ratingRange,
    playerCount: null,
    bestPlayersOnly: false,
    maxPlayTime: null,
    yearFilter: "any",
    categories: [],
    mechanics: [],
    likeGameId: null,
    sortBy: "pareto",
    sortOrder: "desc",
  };
}

/**
 * Compute iterative 2D Pareto frontier ranks (Goldilocks scores) maximizing
 * bayesaverage and minimizing complexity. Runs in O(n log n + k*n).
 */
export function computeGoldilocksScores(games: Game[], maxRank: number = 7): Game[] {
  if (games.length === 0) return [];

  // Sort once by complexity ascending, then rating descending
  const sorted = [...games].sort((a, b) =>
    a.complexity !== b.complexity
      ? a.complexity - b.complexity
      : b.bayesaverage - a.bayesaverage
  );

  const scores = new Map<number, number>();
  let remaining = sorted;

  for (let rank = 1; rank <= maxRank && remaining.length > 0; rank++) {
    const nextRemaining: Game[] = [];
    let bestRating = -Infinity;
    let bestComplexity = -Infinity;

    for (const game of remaining) {
      const isOptimal =
        game.bayesaverage > bestRating ||
        (game.bayesaverage === bestRating && game.complexity === bestComplexity);

      if (isOptimal) {
        scores.set(game.id, rank);
        bestRating = game.bayesaverage;
        bestComplexity = game.complexity;
      } else {
        nextRemaining.push(game);
      }
    }

    remaining = nextRemaining;
  }

  const unranked = maxRank + 1;
  return games.map((game) => {
    const score = scores.get(game.id) ?? unranked;
    return score === game.goldilocks_score ? game : { ...game, goldilocks_score: score };
  });
}

export function hasAttributeFilters(filters: Filters, ratingBounds: [number, number]): boolean {
  return (
    filters.complexityRange[0] > 1 ||
    filters.complexityRange[1] < 5 ||
    filters.ratingRange[0] > ratingBounds[0] ||
    filters.ratingRange[1] < ratingBounds[1] ||
    filters.playerCount !== null ||
    filters.maxPlayTime !== null ||
    filters.yearFilter !== "any" ||
    filters.categories.length > 0 ||
    filters.mechanics.length > 0 ||
    filters.likeGameId !== null
  );
}

export function getComplexityBandForGame(complexity: number, delta = 0.4): [number, number] {
  const min = Math.max(1, Math.round((complexity - delta) * 10) / 10);
  const max = Math.min(5, Math.round((complexity + delta) * 10) / 10);
  return [min, max];
}

/** Changes the search text. Clearing it brings back the filters that `searchAll` left off. */
export function withSearch(filters: Filters, search: string): Filters {
  return { ...filters, search, searchAll: filters.searchAll && search.trim() !== "" };
}

/** The filters that count right now: `unfiltered` and the search text, during a `searchAll`. */
export function appliedFilters(filters: Filters, unfiltered: Filters): Filters {
  return filters.searchAll ? { ...unfiltered, search: filters.search } : filters;
}

/**
 * Takes a change that the controls made to the applied filters over to the visitor's own. During a
 * `searchAll` those are still there, only set aside, and the change turns them back on.
 */
export function withChange(filters: Filters, applied: Filters, next: Filters): Filters {
  const changed = (Object.keys(next) as Array<keyof Filters>).filter(
    (key) => next[key] !== applied[key]
  );
  // "Best with" belongs to the number of players that was chosen along with it
  if (changed.includes("playerCount")) changed.push("bestPlayersOnly");
  return {
    ...filters,
    ...Object.fromEntries(changed.map((key) => [key, next[key]])),
    searchAll: false,
  };
}

/**
 * Whether the filters still list only what a landing page's heading promises. Games that play well
 * with its number of players count too, since the page itself offers to add them.
 */
export function staysOnPage(filters: Filters, page: Filters): boolean {
  return (
    (page.playerCount === null || filters.playerCount === page.playerCount) &&
    filters.complexityRange[0] >= page.complexityRange[0] &&
    filters.complexityRange[1] <= page.complexityRange[1] &&
    keepsNames(filters, page)
  );
}

/** Whether the page's own categories and mechanics, if it has any, are still chosen. */
function keepsNames(filters: Filters, page: Filters): boolean {
  return (
    page.categories.every((name) => filters.categories.includes(name)) &&
    page.mechanics.every((name) => filters.mechanics.includes(name))
  );
}

/**
 * Whether a game needs every chosen category and mechanic, and not just one of each kind. On a
 * page about one of them, whoever adds another wants both, for as long as the page's own is chosen.
 */
export function needsEveryName(filters: Filters, page: Filters): boolean {
  return page.categories.length + page.mechanics.length > 0 && keepsNames(filters, page);
}

/**
 * Someone who names a game wants to see it, whatever its score. So "Goldilocks & Near", the home
 * page's default, doesn't narrow a search or a list of similar games. "Goldilocks #1 only" does,
 * because that is always the visitor's own choice.
 */
export function effectiveTier(filters: Filters): ParetoFilter {
  const namesAGame = filters.search.trim() !== "" || filters.likeGameId !== null;
  return namesAGame && filters.paretoFilter === "pareto-and-near" ? "all" : filters.paretoFilter;
}

/**
 * Pass `searchMatches`, closest title first, when `filters.search` is set. `everyName` is what
 * `needsEveryName` says.
 */
export function filterGames(
  games: Game[],
  filters: Filters,
  maxRank: number = 7,
  recomputeScores: boolean = false,
  searchMatches?: Game[],
  everyName: boolean = false
): Game[] {
  const fitsNames = (chosen: string[], has: (name: string) => boolean) =>
    chosen.length === 0 || (everyName ? chosen.every(has) : chosen.some(has));

  // 1. Apply attribute filters first
  let subset = games.filter((game) => {
    if (
      game.complexity < filters.complexityRange[0] ||
      game.complexity > filters.complexityRange[1]
    ) {
      return false;
    }
    if (
      game.bayesaverage < filters.ratingRange[0] ||
      game.bayesaverage > filters.ratingRange[1]
    ) {
      return false;
    }
    if (filters.playerCount !== null) {
      const list = filters.bestPlayersOnly ? game.bestwith : game.recommendedwith;
      if (!list.includes(filters.playerCount)) return false;
    }
    if (filters.maxPlayTime !== null) {
      // A playing time of 0 means that BoardGameGeek has none
      if (game.playing_time === 0 || game.playing_time > filters.maxPlayTime) return false;
    }
    if (!matchesYearFilter(game.yearpublished, filters.yearFilter)) {
      return false;
    }
    return (
      fitsNames(filters.categories, (name) => game.categories.includes(name)) &&
      fitsNames(filters.mechanics, (name) => hasMechanic(game, name))
    );
  });

  const likeGame = games.find((game) => game.id === filters.likeGameId);
  if (likeGame) subset = findSimilarGames(games, likeGame, subset);

  // 2. Dynamically recompute Goldilocks scores on the filtered subset
  if (recomputeScores) {
    subset = computeGoldilocksScores(subset, maxRank);
  }

  // 3. Apply Goldilocks tier filter
  const tier = effectiveTier(filters);
  const tiered = subset.filter((game) => {
    if (tier === "pareto-only") return game.goldilocks_score === 1;
    if (tier === "pareto-and-near") return game.goldilocks_score <= maxRank;
    return true;
  });

  // 4. A title search keeps its own order, closest title first
  if (searchMatches) {
    const allowedById = new Map(tiered.map((g) => [g.id, g]));
    return searchMatches
      .map((g) => allowedById.get(g.id))
      .filter((g): g is Game => g !== undefined);
  }

  // 5. Sort
  const { sortBy } = filters;
  if (sortBy === "similarity" && likeGame) return tiered; // Already closest first
  return tiered.sort((a, b) => {
    if (sortBy === "pareto" || sortBy === "similarity") {
      if (a.goldilocks_score !== b.goldilocks_score) {
        return filters.sortOrder === "desc"
          ? a.goldilocks_score - b.goldilocks_score
          : b.goldilocks_score - a.goldilocks_score;
      }
      return filters.sortOrder === "desc"
        ? b.bayesaverage - a.bayesaverage
        : a.bayesaverage - b.bayesaverage;
    }

    const diff = a[sortBy] - b[sortBy];
    return filters.sortOrder === "asc" ? diff : -diff;
  });
}

export function hasActiveFilters(filters: Filters, defaults: Filters): boolean {
  return filtersToSearchParams(filters, defaults).toString() !== "";
}

/** Names the filters in force, other than the search and the order, that a visitor has changed. */
export function changedFilters(filters: Filters, defaults: Filters): string[] {
  if (filters.searchAll) return [];
  return (Object.keys(filters) as Array<keyof Filters>).filter(
    (name) =>
      !["search", "sortBy", "sortOrder"].includes(name) &&
      String(filters[name]) !== String(defaults[name])
  );
}

/** Every name that filtersToSearchParams puts in the address. */
export const FILTER_PARAMS = [
  "search", "all", "show", "players", "best", "time", "year", "cmin", "cmax", "rmin", "rmax",
  "category", "mechanic", "like", "sort", "order",
];

/** Finds an address with filters or a shared list, as a regular expression. */
export const HAS_FILTERS = `[?&](${[...FILTER_PARAMS, "shortlist"].join("|")})=`;

/** Says in the address that a filter is off, where the page itself has it on by default. */
const ANY = "any";

function parseRange(
  params: URLSearchParams,
  [minKey, maxKey]: [string, string],
  fallback: [number, number],
  [low, high]: [number, number]
): [number, number] {
  const parse = (key: string, fallbackValue: number) => {
    const value = Number.parseFloat(params.get(key) ?? "");
    return Number.isNaN(value) ? fallbackValue : Math.max(low, Math.min(high, value));
  };
  return [parse(minKey, fallback[0]), parse(maxKey, fallback[1])];
}

/** Splits "A,B", but not the comma and space inside a name like "I Cut, You Choose". */
function parseNames(value: string | null, fallback: string[]): string[] {
  if (!value) return fallback;
  return value === ANY ? [] : value.split(/,(?! )/).filter(Boolean);
}

export function filtersFromSearchParams(
  params: URLSearchParams,
  defaults: Filters,
  ratingBounds: [number, number]
): Filters {
  const next: Filters = { ...defaults };

  const search = params.get("search");
  if (search) next.search = search;
  next.searchAll = next.search.trim() !== "" && params.get("all") === "1";

  const show = params.get("show") as ParetoFilter | null;
  if (show && VALID_PARETO.has(show)) next.paretoFilter = show;

  const players = params.get("players");
  if (players === ANY) {
    next.playerCount = null;
  } else if (players) {
    const parsed = Number.parseInt(players, 10);
    if (parsed >= 1 && parsed <= 6) next.playerCount = parsed;
  }

  const best = params.get("best");
  if (best === "1" || best === "0") next.bestPlayersOnly = best === "1";
  if (next.playerCount === null) next.bestPlayersOnly = false;

  const time = params.get("time");
  if (time) {
    const parsed = Number.parseInt(time, 10);
    if (parsed > 0 && parsed <= 600) next.maxPlayTime = parsed;
  }

  const year = params.get("year") as YearFilter | null;
  if (year && VALID_YEAR_FILTERS.has(year)) next.yearFilter = year;

  next.complexityRange = parseRange(params, ["cmin", "cmax"], defaults.complexityRange, [1, 5]);
  next.ratingRange = parseRange(params, ["rmin", "rmax"], defaults.ratingRange, ratingBounds);

  next.categories = parseNames(params.get("category"), defaults.categories);
  next.mechanics = parseNames(params.get("mechanic"), defaults.mechanics);

  const like = Number.parseInt(params.get("like") ?? "", 10);
  if (like > 0) next.likeGameId = like;

  const sortBy = params.get("sort") as SortBy | null;
  if (sortBy && VALID_SORT_BY.has(sortBy)) next.sortBy = sortBy;

  const sortOrder = params.get("order") as SortOrder | null;
  if (sortOrder && VALID_SORT_ORDER.has(sortOrder)) next.sortOrder = sortOrder;

  return next;
}

export function filtersToSearchParams(filters: Filters, defaults: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.searchAll) params.set("all", "1");
  if (filters.paretoFilter !== defaults.paretoFilter) params.set("show", filters.paretoFilter);
  if (filters.playerCount !== defaults.playerCount) {
    params.set("players", String(filters.playerCount ?? ANY));
  }
  if (filters.playerCount !== null && filters.bestPlayersOnly !== defaults.bestPlayersOnly) {
    params.set("best", filters.bestPlayersOnly ? "1" : "0");
  }
  if (filters.maxPlayTime !== defaults.maxPlayTime && filters.maxPlayTime !== null) {
    params.set("time", String(filters.maxPlayTime));
  }
  if (filters.yearFilter !== defaults.yearFilter) {
    params.set("year", filters.yearFilter);
  }
  if (
    filters.complexityRange[0] !== defaults.complexityRange[0] ||
    filters.complexityRange[1] !== defaults.complexityRange[1]
  ) {
    params.set("cmin", String(filters.complexityRange[0]));
    params.set("cmax", String(filters.complexityRange[1]));
  }
  if (
    filters.ratingRange[0] !== defaults.ratingRange[0] ||
    filters.ratingRange[1] !== defaults.ratingRange[1]
  ) {
    params.set("rmin", String(filters.ratingRange[0]));
    params.set("rmax", String(filters.ratingRange[1]));
  }
  const categories = filters.categories.join(",");
  if (categories !== defaults.categories.join(",")) params.set("category", categories || ANY);
  const mechanics = filters.mechanics.join(",");
  if (mechanics !== defaults.mechanics.join(",")) params.set("mechanic", mechanics || ANY);
  if (filters.likeGameId !== null) params.set("like", String(filters.likeGameId));
  if (filters.sortBy !== defaults.sortBy) params.set("sort", filters.sortBy);
  if (filters.sortOrder !== defaults.sortOrder) params.set("order", filters.sortOrder);
  return params;
}

export function parseShortlistParam(params: URLSearchParams): number[] {
  const raw = params.get("shortlist");
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => Number.parseInt(s, 10))
        .filter((n) => Number.isInteger(n) && n > 0)
    )
  );
}
