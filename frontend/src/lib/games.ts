import { Game, DatasetMeta } from "@/types/game";
import rawGames from "@/data/games.json";
import rawMeta from "@/data/meta.json";

export const DATASET_META: DatasetMeta = rawMeta as DatasetMeta;
export const MAX_GOLDILOCKS_RANK = DATASET_META.maxGoldilocksRank ?? 7;

export const ALL_GAMES: Game[] = (rawGames as Array<Record<string, unknown>>).map((g) => ({
  ...(g as unknown as Game),
  goldilocks_score: Number(g.goldilocks_score ?? g.pareto_rank ?? MAX_GOLDILOCKS_RANK + 1),
}));

export const RATING_BOUNDS: [number, number] = (() => {
  if (ALL_GAMES.length === 0) return [6, 10];
  let min = Infinity;
  let max = -Infinity;
  for (const g of ALL_GAMES) {
    if (g.bayesaverage < min) min = g.bayesaverage;
    if (g.bayesaverage > max) max = g.bayesaverage;
  }
  return [Math.floor(min * 10) / 10, Math.ceil(max * 10) / 10];
})();

export const ALL_CATEGORIES: string[] = Array.from(
  new Set(ALL_GAMES.flatMap((g) => g.categories))
).sort();

export const ALL_MECHANICS: string[] = Array.from(
  new Set(ALL_GAMES.flatMap((g) => g.mechanics))
).sort();

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatUpdatedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
