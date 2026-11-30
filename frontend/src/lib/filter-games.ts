import Fuse from "fuse.js";
import { Game, Filters, ParetoFilter, SortBy, SortOrder, YearFilter } from "@/types/game";

const VALID_PARETO = new Set<ParetoFilter>(["all", "pareto-and-near", "pareto-only"]);
const VALID_SORT_BY = new Set<SortBy>(["pareto", "bayesaverage", "complexity", "yearpublished"]);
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
    paretoFilter: "pareto-and-near",
    complexityRange: [1, 5],
    ratingRange,
    playerCount: null,
    bestPlayersOnly: false,
    maxPlayTime: null,
    yearFilter: "any",
    categories: [],
    mechanics: [],
    sortBy: "pareto",
    sortOrder: "desc",
  };
}

export function createGameSearchIndex(games: Game[]): Fuse<Game> {
  return new Fuse(games, {
    keys: ["name"],
    threshold: 0.4,
    ignoreLocation: true,
  });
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
    filters.mechanics.length > 0
  );
}

export function getComplexityBandForGame(complexity: number, delta = 0.4): [number, number] {
  const min = Math.max(1, Math.round((complexity - delta) * 10) / 10);
  const max = Math.min(5, Math.round((complexity + delta) * 10) / 10);
  return [min, max];
}

export function filterGames(
  games: Game[],
  filters: Filters,
  maxRank: number = 7,
  fuseIndex?: Fuse<Game>,
  recomputeScores: boolean = false
): Game[] {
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
    if (filters.maxPlayTime !== null && game.playing_time > filters.maxPlayTime) {
      return false;
    }
    if (!matchesYearFilter(game.yearpublished, filters.yearFilter)) {
      return false;
    }
    if (
      filters.categories.length > 0 &&
      !filters.categories.some((cat) => game.categories.includes(cat))
    ) {
      return false;
    }
    if (
      filters.mechanics.length > 0 &&
      !filters.mechanics.some((mech) => game.mechanics.includes(mech))
    ) {
      return false;
    }
    return true;
  });

  // 2. Dynamically recompute Goldilocks scores on the filtered subset
  if (recomputeScores) {
    subset = computeGoldilocksScores(subset, maxRank);
  }

  // 3. Apply Goldilocks tier filter
  let tiered = subset.filter((game) => {
    if (filters.paretoFilter === "pareto-only") return game.goldilocks_score === 1;
    if (filters.paretoFilter === "pareto-and-near") return game.goldilocks_score <= maxRank;
    return true;
  });

  // 4. Apply title search without recomputing scores
  const query = filters.search.trim();
  if (query) {
    const allowedById = new Map(tiered.map((g) => [g.id, g]));
    const index = fuseIndex ?? createGameSearchIndex(games);
    return index
      .search(query)
      .map((r) => allowedById.get(r.item.id))
      .filter((g): g is Game => g !== undefined);
  }

  // 5. Sort
  tiered = [...tiered].sort((a, b) => {
    if (filters.sortBy === "pareto") {
      if (a.goldilocks_score !== b.goldilocks_score) {
        return filters.sortOrder === "desc"
          ? a.goldilocks_score - b.goldilocks_score
          : b.goldilocks_score - a.goldilocks_score;
      }
      return filters.sortOrder === "desc"
        ? b.bayesaverage - a.bayesaverage
        : a.bayesaverage - b.bayesaverage;
    }

    const diff = a[filters.sortBy] - b[filters.sortBy];
    return filters.sortOrder === "asc" ? diff : -diff;
  });

  return tiered;
}

export function hasActiveFilters(filters: Filters, defaults: Filters): boolean {
  return (
    filters.search !== defaults.search ||
    filters.paretoFilter !== defaults.paretoFilter ||
    filters.complexityRange[0] !== defaults.complexityRange[0] ||
    filters.complexityRange[1] !== defaults.complexityRange[1] ||
    filters.ratingRange[0] !== defaults.ratingRange[0] ||
    filters.ratingRange[1] !== defaults.ratingRange[1] ||
    filters.playerCount !== defaults.playerCount ||
    filters.bestPlayersOnly !== defaults.bestPlayersOnly ||
    filters.maxPlayTime !== defaults.maxPlayTime ||
    filters.yearFilter !== defaults.yearFilter ||
    filters.categories.join(",") !== defaults.categories.join(",") ||
    filters.mechanics.join(",") !== defaults.mechanics.join(",") ||
    filters.sortBy !== defaults.sortBy ||
    filters.sortOrder !== defaults.sortOrder
  );
}

export function filtersFromSearchParams(params: URLSearchParams, defaults: Filters): Filters {
  const next: Filters = { ...defaults };

  const search = params.get("search");
  if (search) next.search = search;

  const show = params.get("show") as ParetoFilter | null;
  if (show && VALID_PARETO.has(show)) next.paretoFilter = show;

  const players = params.get("players");
  if (players) {
    const parsed = Number.parseInt(players, 10);
    if (parsed >= 1 && parsed <= 6) next.playerCount = parsed;
  }

  if (params.get("best") === "1") next.bestPlayersOnly = true;

  const time = params.get("time");
  if (time) {
    const parsed = Number.parseInt(time, 10);
    if (parsed > 0 && parsed <= 600) next.maxPlayTime = parsed;
  }

  const year = params.get("year") as YearFilter | null;
  if (year && VALID_YEAR_FILTERS.has(year)) next.yearFilter = year;

  const cMin = Number.parseFloat(params.get("cmin") ?? "");
  const cMax = Number.parseFloat(params.get("cmax") ?? "");
  if (!Number.isNaN(cMin) || !Number.isNaN(cMax)) {
    next.complexityRange = [
      !Number.isNaN(cMin) ? Math.max(1, Math.min(5, cMin)) : defaults.complexityRange[0],
      !Number.isNaN(cMax) ? Math.max(1, Math.min(5, cMax)) : defaults.complexityRange[1],
    ];
  }

  const cats = params.get("category");
  if (cats) next.categories = cats.split(",").filter(Boolean);

  const mechs = params.get("mechanic");
  if (mechs) next.mechanics = mechs.split(",").filter(Boolean);

  const sortBy = params.get("sort") as SortBy | null;
  if (sortBy && VALID_SORT_BY.has(sortBy)) next.sortBy = sortBy;

  const sortOrder = params.get("order") as SortOrder | null;
  if (sortOrder && VALID_SORT_ORDER.has(sortOrder)) next.sortOrder = sortOrder;

  return next;
}

export function filtersToSearchParams(filters: Filters, defaults: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.paretoFilter !== defaults.paretoFilter) params.set("show", filters.paretoFilter);
  if (filters.playerCount !== defaults.playerCount && filters.playerCount !== null) {
    params.set("players", String(filters.playerCount));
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
    params.set("cmin", filters.complexityRange[0].toFixed(1));
    params.set("cmax", filters.complexityRange[1].toFixed(1));
  }
  if (filters.categories.length > 0) params.set("category", filters.categories.join(","));
  if (filters.mechanics.length > 0) params.set("mechanic", filters.mechanics.join(","));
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
