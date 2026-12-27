import Fuse from "fuse.js";
import type { Game } from "@/types/game";

export interface SearchResult {
  /** Closest title first. */
  games: Game[];
  /** True when no title contains the words, so these are only similar spellings. */
  isGuess: boolean;
}

export type GameSearch = (query: string) => SearchResult;

const MAX_GUESSES = 10;
const NO_MATCH = 4;

/** Makes "orleans" find "Orléans" and "brass birmingham" find "Brass: Birmingham". */
export function normalizeTitle(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\p{M}'’.]/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function titleDistance(title: string, query: string): number {
  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  const words = query.split(" ");
  if (words.every((word) => ` ${title}`.includes(` ${word}`))) return 2;
  // "xwing" for "x wing"
  const joinedQuery = words.join("");
  const titleWords = title.split(" ");
  if (titleWords.some((_, i) => titleWords.slice(i).join("").startsWith(joinedQuery))) return 2;
  if (words.every((word) => title.includes(word))) return 3;
  return NO_MATCH;
}

export function createGameSearch(games: Game[]): GameSearch {
  // Shortest first, because of two titles that hold the query the shorter one is closer to it
  const entries = games
    .map((game) => ({ game, title: normalizeTitle(game.name) }))
    .sort((a, b) => a.title.length - b.title.length || b.game.bayesaverage - a.game.bayesaverage);
  const similarTitles = new Fuse(entries, {
    keys: ["title"],
    threshold: 0.3,
    ignoreLocation: true,
  });

  const guess = (query: string): Game[] => {
    const similar = similarTitles.search(query).map(({ item }) => item);
    // One word may still be right, as in "Settlers of Catan"
    const words = query.split(" ").filter((word) => word.length > 3);
    const sharingAWord = entries.filter(({ title }) =>
      title.split(" ").some((word) => words.includes(word))
    );
    return [...new Set([...similar, ...sharingAWord])].slice(0, MAX_GUESSES).map(({ game }) => game);
  };

  return (rawQuery) => {
    const query = normalizeTitle(rawQuery);
    if (!query) return { games: [], isGuess: false };

    const matches = entries
      .map(({ game, title }) => ({ game, distance: titleDistance(title, query) }))
      .filter(({ distance }) => distance < NO_MATCH)
      .sort((a, b) => a.distance - b.distance);
    return matches.length > 0
      ? { games: matches.map(({ game }) => game), isGuess: false }
      : { games: guess(query), isGuess: true };
  };
}
