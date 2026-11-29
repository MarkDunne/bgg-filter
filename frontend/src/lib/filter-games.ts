import Fuse from "fuse.js";
import { Game, Filters, ParetoFilter, SortBy, SortOrder } from "@/types/game";

const VALID_PARETO = new Set<ParetoFilter>(["all", "pareto-and-near", "pareto-only"]);
const VALID_SORT_BY = new Set<SortBy>(["pareto", "bayesaverage", "complexity"]);
const VALID_SORT_ORDER = new Set<SortOrder>(["asc", "desc"]);

export function createDefaultFilters(ratingRange: [number, number]): Filters {
  return {
    search: "",
    paretoFilter: "pareto-and-near",
    complexityRange: [1, 5],
    ratingRange,
    playerCount: null,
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

export function filterGames(
  games: Game[],
  filters: Filters,
  maxRank: number = 7,
  fuseIndex?: Fuse<Game>
): Game[] {
  const query = filters.search.trim();
  const candidates = query
    ? (fuseIndex ?? createGameSearchIndex(games)).search(query).map((r) => r.item)
    : games;

  const filtered = candidates.filter((game) => {
    if (filters.paretoFilter === "pareto-only" && game.goldilocks_score !== 1) {
      return false;
    }
    if (filters.paretoFilter === "pareto-and-near" && game.goldilocks_score > maxRank) {
      return false;
    }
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
    if (filters.playerCount !== null && !game.recommendedwith.includes(filters.playerCount)) {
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

  if (query) return filtered;

  return filtered.sort((a, b) => {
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
    filters.categories.join(",") !== defaults.categories.join(",") ||
    filters.mechanics.join(",") !== defaults.mechanics.join(",") ||
    filters.sortBy !== defaults.sortBy ||
    filters.sortOrder !== defaults.sortOrder
  );
}

export function filtersFromSearchParams(
  params: URLSearchParams,
  defaults: Filters
): Filters {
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
