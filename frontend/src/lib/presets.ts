import type { Filters } from "@/types/game";

export interface FilterPreset {
  id: string;
  label: string;
  patch: Partial<Filters>;
  isActive: (f: Filters) => boolean;
}

export const PRESETS: FilterPreset[] = [
  {
    id: "optimal",
    label: "Goldilocks #1",
    patch: { paretoFilter: "pareto-only" },
    isActive: (f) => f.paretoFilter === "pareto-only",
  },
  {
    id: "two-player",
    label: "Best for 2 players",
    patch: { playerCount: 2, bestPlayersOnly: true },
    isActive: (f) => f.playerCount === 2 && f.bestPlayersOnly,
  },
  {
    id: "quick",
    label: "Under 60 min",
    patch: { maxPlayTime: 60 },
    isActive: (f) => f.maxPlayTime === 60,
  },
  {
    id: "light",
    label: "Light games (< 2.2)",
    patch: { complexityRange: [1, 2.2] },
    isActive: (f) => f.complexityRange[0] === 1 && f.complexityRange[1] <= 2.2,
  },
  {
    id: "heavy",
    label: "Heavy (3.5+)",
    patch: { complexityRange: [3.5, 5] },
    isActive: (f) => f.complexityRange[0] >= 3.5 && f.complexityRange[1] === 5,
  },
  {
    id: "solo",
    label: "Solo Friendly",
    patch: { playerCount: 1, bestPlayersOnly: false },
    isActive: (f) => f.playerCount === 1,
  },
];

/**
 * Turns one quick view on or off and leaves every other filter alone, so that they add up in any
 * order. Turned off, its filters go back to what the page starts with, or, where the page starts
 * with this very view, to no filter at all.
 */
export function togglePreset(
  filters: Filters,
  preset: FilterPreset,
  pageDefaults: Filters,
  noFilters: Filters
): Filters {
  if (!preset.isActive(filters)) return { ...filters, ...preset.patch };

  const resetTo = (source: Filters): Filters => ({
    ...filters,
    ...Object.fromEntries(
      Object.keys(preset.patch).map((key) => [key, source[key as keyof Filters]])
    ),
  });
  const next = resetTo(pageDefaults);
  return preset.isActive(next) ? resetTo(noFilters) : next;
}
