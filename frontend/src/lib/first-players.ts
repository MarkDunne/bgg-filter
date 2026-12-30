export const FIRST_PLAYERS_PATH = "/who-goes-first-in-board-games";

/** The ways in which a rulebook picks who starts, as the page names them. How they are told apart is in the README. */
export const WAYS = {
  chance: "Chance: a draw, a dice roll or “randomly”",
  playful: "Something playful, like who last petted a cat",
  pick: "The players just pick someone",
  nobody: "Nobody: all play at once, or as a team",
  game: "The game itself: a card, a piece or a role",
  youngest: "The youngest player",
  silent: "It doesn’t say",
  oldest: "The oldest player",
} as const;
export type Way = keyof typeof WAYS;

/** One entry of src/data/first-players.json. The playful ones come first there, the best at the top. */
export interface FirstPlayerRule {
  name: string;
  /** The name on the page, if the rulebook is of another edition than the finder's game. */
  shownAs?: string;
  way: Way;
  /** The publisher's own file. */
  rulebook: string;
  /** The page of that file, where we know it. */
  page?: number;
  /** A playful rule in our own words, as it goes on after "Whoever". */
  who?: string;
}

/** The rulebook, at the page with the rule in browsers that can do that. */
export function rulebookLink({ rulebook, page }: FirstPlayerRule): string {
  return page ? `${rulebook}#page=${page}` : rulebook;
}

/** A playful rule as a sentence, to read out at the table. */
export function ruleSentence({ who }: FirstPlayerRule): string {
  return `Whoever ${who} starts.`;
}

/** Whether a playful rule asks who did something last, and not who is or has the most of something. */
export const asksWhoLast = ({ who = "" }: FirstPlayerRule) => /\blast\b/.test(who);

export interface WayCount {
  way: Way;
  games: number;
  share: number;
}

/** How many rulebooks use each way, the most common first. */
export function countWays(rules: FirstPlayerRule[]): WayCount[] {
  return (Object.keys(WAYS) as Way[])
    .map((way) => {
      const games = rules.filter((rule) => rule.way === way).length;
      return { way, games, share: games / rules.length };
    })
    .sort((a, b) => b.games - a.games);
}

/** The numbers from 0 up to `length`, in a random order. */
export function shuffledIndexes(length: number, random: () => number = Math.random): number[] {
  const indexes = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }
  return indexes;
}
