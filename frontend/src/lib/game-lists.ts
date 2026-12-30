import type { Game } from "@/types/game";
import { isCooperative } from "./cooperative.ts";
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

/** Keeps only the best rated of several editions of a game, and leaves the order as it was. */
export function bestRatedEditions(games: Game[]): Game[] {
  const best = new Map<string, Game>();
  for (const game of games) {
    const name = nameWithoutEdition(game.name);
    const other = best.get(name);
    if (!other || game.bayesaverage > other.bayesaverage) best.set(name, game);
  }
  const kept = new Set(best.values());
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
  "wingspan",
  "zombicide",
];

const isBoxOf = (name: string, series: string) =>
  name === series || name.startsWith(`${series}:`) || name.startsWith(`${series} –`);

function seriesOrName(game: Game): string {
  const name = nameWithoutEdition(game.name);
  // "Wingspan Asia" has no colon. Only a listed series can be told by its first words alone
  return SERIES.find((series) => isBoxOf(name, series) || name.startsWith(`${series} `)) ?? name;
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

export function createGroup(heading: string, games: ListedGame[], limit = Infinity): GameGroup {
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

export function withoutGaps(sections: ListSection[]): ListSection[] {
  return sections
    .map((section) => ({
      ...section,
      groups: section.groups.filter((group) => group.games.length > 0),
    }))
    .filter((section) => section.groups.length > 0);
}

/** Best rated first, each marked if it is the best rated for its weight in this list. */
export function rank(games: Game[]): ListedGame[] {
  const chosen = firstOfEachSeries(bestRatedEditions(games).sort(byRating));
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
 * Add others as they turn up. Those for cooperative games are in cooperative.ts.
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

/** Laying tiles is a side element here, or there are none to lay side by side. */
export const NOT_ABOUT_TILE_PLACEMENT = new Map([
  [224517, "Brass: Birmingham"], // The tiles stand for businesses, and go on marked spaces
  [28720, "Brass: Lancashire"],
  [365717, "Clank!: Catacombs"], // A deck builder, in which the cave is laid out as you go
  [416851, "Castle Combo"], // Cards, not tiles
  [350184, "Earth"], // Cards too
  [285192, "Destinies"], // The tiles are the map that an app has you turn over
  [132531, "Roll for the Galaxy"], // The tiles are planets and technologies in a row
  [82222, "Xia: Legends of a Drift System"], // They are the space that you fly into
  [72125, "Eclipse: New Dawn for the Galaxy"],
  [12493, "Twilight Imperium: Third Edition"],
  [121921, "Robinson Crusoe: Adventures on the Cursed Island"],
  [163068, "Trickerion: Legends of Illusion"],
  [262211, "Cloudspire"],
]);

/** Animals are one good among many here, or hardly appear. */
export const NOT_ABOUT_ANIMALS = new Map([
  [84876, "The Castles of Burgundy"],
  [177736, "A Feast for Odin"],
  [102794, "Caverna: The Cave Farmers"], // Farms, with animals as one part
  [31260, "Agricola"],
  [200680, "Agricola (Revised Edition)"],
  [300322, "Hallertau"],
  [332290, "Stardew Valley"],
  [350184, "Earth"], // Mostly plants
  [266524, "Parks"], // A hike, on which wildlife is a kind of token
  [437306, "Parks"],
  [247367, "Air, Land, & Sea"], // The Second World War
  [454103, "Magical Athlete"], // A race between all sorts of odd characters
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

/** The best rated few at each level of complexity, from easy to heavy, for under a full list. */
function bestAtEachLevel(games: Game[]): GameList {
  const chosen = rank(games);
  const groups = groupByComplexity(chosen, GAMES_PER_GROUP_BELOW_FINDER);
  return {
    sections: withoutGaps([{ heading: "Best rated at each level", groups }]),
    total: chosen.length,
  };
}

/** The games voted best with a number of players, from easy to heavy. */
export function bestWithByComplexity(games: Game[], count: number): GameList {
  return bestAtEachLevel(games.filter((game) => game.bestwith.includes(count)));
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
  const chosen = rank(games.filter((game) => game.bestwith.includes(6)));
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
  return bestAtEachLevel(games.filter(isCooperative));
}

export function tilePlacementGames(games: Game[]): GameList {
  return bestAtEachLevel(
    games.filter(
      (game) =>
        game.mechanics.includes("Tile Placement") && !NOT_ABOUT_TILE_PLACEMENT.has(game.id)
    )
  );
}

export function animalGames(games: Game[]): GameList {
  return bestAtEachLevel(
    games.filter((game) => game.categories.includes("Animals") && !NOT_ABOUT_ANIMALS.has(game.id))
  );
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
          createGroup("Best with one player, by vote", best, limit),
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
  const candidates = bestRatedEditions(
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
