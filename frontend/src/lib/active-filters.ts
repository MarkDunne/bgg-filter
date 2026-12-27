import type { Filters } from "@/types/game";
import { YEAR_FILTER_OPTIONS, effectiveTier } from "./filter-games.ts";
import { PRESETS } from "./presets.ts";

export interface ActiveFilter {
  key: keyof Filters;
  label: string;
  /** The change that takes this filter off, and leaves the others alone. */
  off: Partial<Filters>;
  /** A pressed quick view already shows it, and takes it off. */
  isQuickView: boolean;
}

const SORT_LABELS: Record<string, string> = {
  "bayesaverage-desc": "Highest rated first",
  "bayesaverage-asc": "Lowest rated first",
  "complexity-asc": "Lightest first",
  "complexity-desc": "Heaviest first",
  "yearpublished-desc": "Newest first",
};

const formatRange = ([low, high]: [number, number]) => `${low.toFixed(1)}–${high.toFixed(1)}`;

/**
 * Everything that narrows or reorders the list right now, a page's own filters included. The
 * search text is left out, since its box always shows it.
 */
export function activeFilters(
  filters: Filters,
  noFilters: Filters,
  anchorName: string | null
): ActiveFilter[] {
  const found: Omit<ActiveFilter, "isQuickView">[] = [];
  const add = <K extends keyof Filters>(key: K, label: string, value: Filters[K]) =>
    found.push({ key, label, off: { [key]: value } });

  if (anchorName) add("likeGameId", `Like ${anchorName}`, null);
  if (filters.playerCount !== null) {
    const players = filters.playerCount === 1 ? "1 player" : `${filters.playerCount} players`;
    found.push({
      key: "playerCount",
      label: filters.bestPlayersOnly ? `Best with ${players}` : players,
      off: { playerCount: null, bestPlayersOnly: false },
    });
  }
  if (filters.maxPlayTime !== null) add("maxPlayTime", `Up to ${filters.maxPlayTime} min`, null);
  if (filters.complexityRange.join() !== noFilters.complexityRange.join()) {
    add("complexityRange", `Complexity ${formatRange(filters.complexityRange)}`, noFilters.complexityRange);
  }
  if (filters.ratingRange.join() !== noFilters.ratingRange.join()) {
    add("ratingRange", `Rating ${formatRange(filters.ratingRange)}`, noFilters.ratingRange);
  }
  if (filters.yearFilter !== "any") {
    const year = YEAR_FILTER_OPTIONS.find((option) => option.value === filters.yearFilter);
    add("yearFilter", year?.label ?? filters.yearFilter, "any");
  }
  for (const key of ["categories", "mechanics"] as const) {
    for (const name of filters[key]) {
      add(key, name, filters[key].filter((other) => other !== name));
    }
  }
  const tier = effectiveTier(filters);
  if (tier !== "all") {
    add("paretoFilter", tier === "pareto-only" ? "Goldilocks #1 only" : "Goldilocks & Near", "all");
  }
  const sort = SORT_LABELS[`${filters.sortBy}-${filters.sortOrder}`];
  if (sort && filters.search.trim() === "") {
    found.push({
      key: "sortBy",
      label: sort,
      off: { sortBy: noFilters.sortBy, sortOrder: noFilters.sortOrder },
    });
  }

  const pressed = PRESETS.filter((preset) => preset.isActive(filters));
  return found.map((filter) => ({
    ...filter,
    isQuickView: pressed.some((preset) => filter.key in preset.patch),
  }));
}
