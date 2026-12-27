import type { Game } from "@/types/game";
import { computeGoldilocksScores } from "./filter-games.ts";
import { findSimilarGames } from "./similar-games.ts";

/*
 * The lists on the pages in question-pages.ts and list-guides.ts. They are worked out from the game data at build
 * time, and groups without games are left out, so a data update can't leave a gap.
 */

export interface ListedGame {
  game: Game;
  /** No game in the whole list is both better rated and as easy or easier. */
  isBestForWeight: boolean;
  /** Only on a "games like" page. */
  likeness?: {
    /** Complexity compared with the other game, to one decimal. Below zero is lighter. */
    complexityGap: number;
    /** What the two have in common, in plain words. */
    shared: string[];
    /** How many of the other game's categories and mechanics this one has too. */
    sharedCount: number;
  };
}

export interface GameGroup {
  heading: string;
  games: ListedGame[];
  /** How many games belong in the group, of which `games` may hold only the first few. */
  total: number;
}

export interface ListSection {
  heading: string;
  groups: GameGroup[];
}

export interface GameList {
  sections: ListSection[];
  /** How many games were chosen, with those that a long group leaves out. */
  total: number;
}

const COMPLEXITY_BANDS = [
  { heading: "Easy (complexity under 2.0)", below: 2 },
  { heading: "Easier to learn (2.0 to under 2.75)", below: 2.75 },
  { heading: "Medium (2.75 to under 3.5)", below: 3.5 },
  { heading: "Heavy (3.5 and up)", below: Infinity },
];

/** A longer list than this shows only the first few games of each group. */
const MAX_FULL_LIST = 40;
const GAMES_PER_GROUP = 8;
/** The pages with the finder on them hold the whole list there, so their tables are shorter. */
const GAMES_PER_GROUP_BELOW_FINDER = 5;

const roundTo = (value: number, decimals: number) => Number(value.toFixed(decimals));
/** BoardGameGeek gives a playing time of 0 where it has none. */
const hasPlayingTime = (game: Game) => game.playing_time > 0;
const byRating = (a: Game, b: Game) => b.bayesaverage - a.bayesaverage;

/** "Agricola (Revised Edition)" and "Dominion: Second Edition" become "agricola" and "dominion". */
function nameWithoutEdition(name: string): string {
  return name
    .replace(/\s*\([^)]*(Edition|Core Set)[^)]*\)/g, "")
    .replace(/(:\s*|\s+[–-]\s+)[^:–]*(Edition|Core Set)$/, "")
    .trim()
    .toLowerCase();
}

/** Keeps only the newest of several editions of a game, and leaves the order as it was. */
export function newestEditions(games: Game[]): Game[] {
  const newest = new Map<string, Game>();
  for (const game of games) {
    const name = nameWithoutEdition(game.name);
    const other = newest.get(name);
    if (!other || game.yearpublished > other.yearpublished) newest.set(name, game);
  }
  const kept = new Set(newest.values());
  return games.filter((game) => kept.has(game));
}

/**
 * Series in which no box has just the series' name. The start of a name isn't enough to tell them,
 * since games that only share a licence, such as Star Wars, start alike too.
 */
const SERIES = [
  "azul",
  "clank!",
  "disney villainous",
  "dixit",
  "eclipse",
  "exit: the game",
  "imperium",
  "pandemic legacy",
  "shadows of brimstone",
  "sherlock holmes consulting detective",
  "the crew",
  "through the ages",
  "unlock!",
  "zombicide",
];

const isBoxOf = (name: string, series: string) =>
  name === series || name.startsWith(`${series}:`) || name.startsWith(`${series} –`);

function seriesOrName(game: Game): string {
  const name = nameWithoutEdition(game.name);
  return SERIES.find((series) => isBoxOf(name, series)) ?? name;
}

/**
 * Keeps the first box of each series, so that one game doesn't fill a table. "Aeon's End: Legacy"
 * belongs to the series of "Aeon's End", if that is in the list too.
 */
export function firstOfEachSeries(games: Game[]): Game[] {
  const kept: Game[] = [];
  for (const game of games) {
    const name = seriesOrName(game);
    const isRepeat = kept.some((other) => {
      const otherName = seriesOrName(other);
      return isBoxOf(name, otherName) || isBoxOf(otherName, name);
    });
    if (!isRepeat) kept.push(game);
  }
  return kept;
}

function createGroup(heading: string, games: ListedGame[], limit = Infinity): GameGroup {
  return { heading, games: games.slice(0, limit), total: games.length };
}

function groupByComplexity(games: ListedGame[], limit: number): GameGroup[] {
  // As the page shows it, so that no "2.00" is listed under 2
  const bandOf = ({ game }: ListedGame) =>
    COMPLEXITY_BANDS.find((band) => roundTo(game.complexity, 2) < band.below);
  return COMPLEXITY_BANDS.map((band) =>
    createGroup(
      band.heading,
      games.filter((listed) => bandOf(listed) === band),
      limit
    )
  );
}

function withoutGaps(sections: ListSection[]): ListSection[] {
  return sections
    .map((section) => ({
      ...section,
      groups: section.groups.filter((group) => group.games.length > 0),
    }))
    .filter((section) => section.groups.length > 0);
}

/** Best rated first, each marked if it is the best rated for its weight in this list. */
function rank(games: Game[]): ListedGame[] {
  const chosen = firstOfEachSeries(newestEditions(games).sort(byRating));
  // Compared as the page shows them, or a mark can look wrong to a reader
  const asShown = chosen.map((game) => ({
    ...game,
    complexity: roundTo(game.complexity, 2),
    bayesaverage: roundTo(game.bayesaverage, 2),
  }));
  const best = new Set(
    computeGoldilocksScores(asShown, 1)
      .filter((game) => game.goldilocks_score === 1)
      .map((game) => game.id)
  );
  return chosen.map((game) => ({ game, isBestForWeight: best.has(game.id) }));
}

/*
 * BoardGameGeek labels a game with a mechanic even where it is a side element, or where it only
 * comes with a variant. So the games below have the label, but would be wrong on a page about it.
 * Add others as they turn up.
 */

/** Worker placement is a side element here, or works in another way. */
export const NOT_ABOUT_WORKER_PLACEMENT = new Map([
  [157354, "Five Tribes"], // You pick up pieces that are already on the board
  [192458, "51st State: Master Set"],
  [270844, "Imperial Settlers: Empires of the North"],
  [422674, "Saltfjord"],
  [298383, "Golem"],
  [192836, "The Colonists"], // You walk one pawn from place to place
  [332290, "Stardew Valley"], // You move one pawn between places, and can share a place
  [269207, "The Taverns of Tiefenthal"], // You put dice on your own board
  [220520, "Caverna: Cave vs Cave"], // You take action tiles, and have no workers to place
]);

/** Players are opponents by default here, and playing together is a variant or an extra mode. */
export const MAINLY_COMPETITIVE = new Map([
  [284653, "Mind MGMT"], // One against the rest
  [230253, "Star Realms: Frontiers"],
  [141572, "Paperback"],
  [422780, "Mistborn: The Deckbuilding Game"],
  [262211, "Cloudspire"],
  [96848, "Mage Knight Board Game"],
  [337627, "Voidfall"],
  [367966, "Endeavor: Deep Sea"],
  [307305, "Bullet"],
  [699, "HeroQuest"], // One against the rest
]);

export function workerPlacementForTwo(games: Game[]): GameList {
  const chosen = rank(
    games.filter(
      (game) =>
        game.bestwith.includes(2) &&
        game.mechanics.includes("Worker Placement") &&
        !NOT_ABOUT_WORKER_PLACEMENT.has(game.id)
    )
  );
  const limit = chosen.length > MAX_FULL_LIST ? GAMES_PER_GROUP : Infinity;
  return {
    sections: withoutGaps([{ heading: "The games", groups: groupByComplexity(chosen, limit) }]),
    total: chosen.length,
  };
}

const NOT_FULLY_COOPERATIVE = ["Semi-Cooperative Game", "Traitor Game", "One vs. Many"];

function isCooperative(game: Game): boolean {
  return (
    game.mechanics.includes("Cooperative Game") &&
    !MAINLY_COMPETITIVE.has(game.id) &&
    !NOT_FULLY_COOPERATIVE.some((mechanic) => game.mechanics.includes(mechanic))
  );
}

/** Two sections of four groups each, so it shows fewer games in each group. */
const COOP_GAMES_PER_GROUP = 5;

export function coopForTwo(games: Game[]): GameList {
  const chosen = rank(games.filter((game) => game.bestwith.includes(2) && isCooperative(game)));
  const isShort = ({ game }: ListedGame) => hasPlayingTime(game) && game.playing_time <= 60;
  const groups = (part: ListedGame[]) => groupByComplexity(part, COOP_GAMES_PER_GROUP);
  return {
    sections: withoutGaps([
      { heading: "An hour or less", groups: groups(chosen.filter(isShort)) },
      { heading: "Longer evenings", groups: groups(chosen.filter((g) => !isShort(g))) },
    ]),
    total: chosen.length,
  };
}

function bestWith(games: Game[], count: number): ListedGame[] {
  return rank(games.filter((game) => game.bestwith.includes(count)));
}

/** Heads the tables under a full list, where "The games" would say nothing. */
const BEST_AT_EACH_LEVEL = "The best rated at each level";

/** The games voted best with a number of players, from easy to heavy. */
export function bestWithByComplexity(games: Game[], count: number): GameList {
  const chosen = bestWith(games, count);
  const groups = groupByComplexity(chosen, GAMES_PER_GROUP_BELOW_FINDER);
  return { sections: withoutGaps([{ heading: BEST_AT_EACH_LEVEL, groups }]), total: chosen.length };
}

/** Heaviest first, so that it doesn't open with the same games as the page for beginners. */
export function bestSolo(games: Game[]): GameList {
  const { sections, total } = bestWithByComplexity(games, 1);
  return {
    sections: sections.map((section) => ({ ...section, groups: section.groups.toReversed() })),
    total,
  };
}

/** Two groups instead of four, so each shows more games. */
const GAMES_PER_GROUP_FOR_SIX = 10;

/** Most games for six are light, so the others come first, where they can be found. */
export function bestWithSix(games: Game[]): GameList {
  const chosen = bestWith(games, 6);
  const isLight = ({ game }: ListedGame) => roundTo(game.complexity, 2) < 2;
  const group = (heading: string, part: ListedGame[]) =>
    createGroup(heading, part, GAMES_PER_GROUP_FOR_SIX);
  return {
    sections: withoutGaps([
      {
        heading: "Bigger games and party games",
        groups: [
          group("More to think about (complexity 2.0 and up)", chosen.filter((g) => !isLight(g))),
          group("Party and other light games (under 2.0)", chosen.filter(isLight)),
        ],
      },
    ]),
    total: chosen.length,
  };
}

export function cooperativeGames(games: Game[]): GameList {
  const chosen = rank(games.filter(isCooperative));
  const groups = groupByComplexity(chosen, GAMES_PER_GROUP_BELOW_FINDER);
  return { sections: withoutGaps([{ heading: BEST_AT_EACH_LEVEL, groups }]), total: chosen.length };
}

/** The games with a Goldilocks Score of 1, from easy to heavy. */
export function bestAtEveryLevel(games: Game[]): GameList {
  const chosen = games
    .filter((game) => game.goldilocks_score === 1)
    .sort((a, b) => a.complexity - b.complexity)
    .map((game) => ({ game, isBestForWeight: false })); // Said once, above the table
  return {
    sections: withoutGaps([
      { heading: "Best rated at every level", groups: [createGroup("From easy to heavy", chosen)] },
    ]),
    total: chosen.length,
  };
}

export function soloForBeginners(games: Game[]): GameList {
  const chosen = rank(
    games.filter(
      (game) => game.recommendedwith.includes(1) && game.complexity <= 2 && hasPlayingTime(game)
    )
  );
  const limit = chosen.length > MAX_FULL_LIST ? GAMES_PER_GROUP : Infinity;

  const best = chosen.filter(({ game }) => game.bestwith.includes(1));
  const others = chosen.filter((listed) => !best.includes(listed));
  const isQuick = ({ game }: ListedGame) => game.playing_time <= 30;
  return {
    sections: withoutGaps([
      {
        heading: "The games",
        groups: [
          createGroup("Voted best with one player", best, limit),
          createGroup("Good alone, 30 minutes or less", others.filter(isQuick), limit),
          createGroup("Good alone, over 30 minutes", others.filter((g) => !isQuick(g)), limit),
        ],
      },
    ]),
    total: chosen.length,
  };
}

/**
 * What a "games like" page may say that two games share, most telling first. Only these labels of
 * BoardGameGeek hold for every game we checked. Others, such as "Set Collection", "Income" and
 * "Race", were often untrue as a plain statement, so they count for the matching but aren't named.
 */
const PLAIN_TRAITS: { words: string; has: (game: Game) => boolean }[] = [
  { words: "animals or other creatures", has: (game) => game.categories.includes("Animals") },
  { words: "hexagonal spaces or tiles", has: (game) => game.mechanics.includes("Hexagon Grid") },
  { words: "filling a grid", has: (game) => game.mechanics.includes("Grid Coverage") },
  {
    words: "building up a layout",
    has: (game) => game.mechanics.includes("Tile Placement"),
  },
  {
    words: "picking from a shared display",
    has: (game) => game.mechanics.includes("Open Drafting"),
  },
  {
    words: "choosing what to play from your hand",
    has: (game) => game.mechanics.includes("Hand Management"),
  },
  { words: "a way to play alone", has: (game) => game.min_players === 1 },
];

export const traitsOf = (game: Game) => [...new Set([...game.categories, ...game.mechanics])];

const CLOSEST_MATCHES = 5;

/** The games most like one, as the finder matches them: the closest, then the lighter ones. */
export function gamesLike(games: Game[], like: Game): GameList {
  // Playing together or against each other makes a different evening, whatever else is shared
  const candidates = newestEditions(
    games.filter(
      (game) =>
        hasPlayingTime(game) &&
        nameWithoutEdition(game.name) !== nameWithoutEdition(like.name) &&
        isCooperative(game) === isCooperative(like)
    )
  );
  const matches = firstOfEachSeries(findSimilarGames(games, like, candidates)).map((game) => ({
    game,
    isBestForWeight: false,
    likeness: {
      complexityGap: roundTo(game.complexity - like.complexity, 1),
      shared: PLAIN_TRAITS.filter(({ has }) => has(game) && has(like)).map(({ words }) => words),
      sharedCount: traitsOf(like).filter((trait) => traitsOf(game).includes(trait)).length,
    },
  }));

  const closest = matches.slice(0, CLOSEST_MATCHES);
  const others = matches.slice(CLOSEST_MATCHES);
  const lighter = others.filter((m) => m.likeness.complexityGap <= -0.5);
  const isShort = (m: ListedGame) => m.game.playing_time <= 90;
  const similarWeight = others.filter((m) => Math.abs(m.likeness.complexityGap) < 0.5);
  return {
    sections: withoutGaps([
      { heading: "The closest matches", groups: [createGroup("Most in common", closest)] },
      {
        heading: "More games like it",
        groups: [
          createGroup("Lighter, and 90 minutes or less", lighter.filter(isShort), GAMES_PER_GROUP),
          createGroup(
            "Lighter, but still a long game",
            lighter.filter((m) => !isShort(m)),
            GAMES_PER_GROUP
          ),
          createGroup("About as complex", similarWeight, GAMES_PER_GROUP),
        ],
      },
    ]),
    total: closest.length + lighter.length + similarWeight.length,
  };
}
