export interface Game {
  id: number;
  name: string;
  description: string;
  thumbnail: string;
  yearpublished: number;
  bayesaverage: number;
  average: number;
  usersrated: number;
  link: string;
  complexity: number;
  min_players: number;
  max_players: number;
  playing_time: number;
  categories: string[];
  mechanics: string[];
  types: string[];
  bestwith: number[];
  recommendedwith: number[];
  goldilocks_score: number;
}

export interface DatasetMeta {
  updatedAt: string;
  sourceDate: string;
  gameCount: number;
  maxGoldilocksRank: number;
  optimalCount: number;
}

export type ParetoFilter = "all" | "pareto-and-near" | "pareto-only";
export type SortBy = "pareto" | "bayesaverage" | "complexity";
export type SortOrder = "asc" | "desc";

export interface Filters {
  search: string;
  paretoFilter: ParetoFilter;
  complexityRange: [number, number];
  ratingRange: [number, number];
  playerCount: number | null;
  bestPlayersOnly: boolean;
  maxPlayTime: number | null;
  categories: string[];
  mechanics: string[];
  sortBy: SortBy;
  sortOrder: SortOrder;
}
