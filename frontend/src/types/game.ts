/** A game as the browser has it. Its description is loaded by use-description.ts. */
export interface Game {
  id: number;
  name: string;
  thumbnail: string;
  yearpublished: number;
  bayesaverage: number;
  usersrated: number;
  link: string;
  complexity: number;
  min_players: number;
  max_players: number;
  playing_time: number;
  categories: string[];
  mechanics: string[];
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
export type SortBy = "pareto" | "bayesaverage" | "complexity" | "yearpublished" | "similarity";
export type SortOrder = "asc" | "desc";
export type YearFilter =
  | "any"
  | "2024+"
  | "2022+"
  | "2020+"
  | "2015+"
  | "2010-2019"
  | "2000-2009"
  | "pre-2000";

export interface Filters {
  search: string;
  /** Searches the whole list, and leaves the other filters off until the search is cleared. */
  searchAll: boolean;
  paretoFilter: ParetoFilter;
  complexityRange: [number, number];
  ratingRange: [number, number];
  playerCount: number | null;
  bestPlayersOnly: boolean;
  maxPlayTime: number | null;
  yearFilter: YearFilter;
  categories: string[];
  mechanics: string[];
  /** Lists only the games most like this one. */
  likeGameId: number | null;
  sortBy: SortBy;
  sortOrder: SortOrder;
}
