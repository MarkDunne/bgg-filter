import type { Game } from "@/types/game";
import { computeGoldilocksScores } from "./filter-games.ts";
import { findSimilarGames } from "./similar-games.ts";

/*
 * The lists on the pages in question-pages.ts. They are worked out from the game data at build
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
    /** The categories and mechanics that both have, rarest first. */
    sharedTraits: string[];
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
  /** How many games they were chosen from. */
  pool: number;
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

const roundTo = (value: number, decimals: number) => Number(value.toFixed(decimals));
/** BoardGameGeek gives a playing time of 0 where it has none. */
const hasPlayingTime = (game: Game) => game.playing_time > 0;
const byRating = (a: Game, b: Game) => b.bayesaverage - a.bayesaverage;

/** "Agricola (Revised Edition)" and "Dominion: Second Edition" become "agricola" and "dominion". */
function nameWithoutEdition(name: string): string {
  return name
    .replace(/\s*\([^)]*(Edition|Core Set)[^)]*\)/g, "")
    .replace(/\s*[:–-]\s*(Second|Third|Fourth|Revised|New)[^:]*(Edition|Core Set)$/, "")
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
  return computeGoldilocksScores(newestEditions(games), 1)
    .sort(byRating)
    .map((game) => ({ game, isBestForWeight: game.goldilocks_score === 1 }));
}

export function workerPlacementForTwo(games: Game[]): GameList {
  const pool = games.filter(
    (game) =>
      game.mechanics.includes("Worker Placement") && game.min_players <= 2 && game.max_players >= 2
  );
  const chosen = rank(pool.filter((game) => game.bestwith.includes(2)));
  const limit = chosen.length > MAX_FULL_LIST ? GAMES_PER_GROUP : Infinity;
  return {
    sections: withoutGaps([{ heading: "The games", groups: groupByComplexity(chosen, limit) }]),
    total: chosen.length,
    pool: newestEditions(pool).length,
  };
}

const NOT_FULLY_COOPERATIVE = ["Semi-Cooperative Game", "Traitor Game", "One vs. Many"];

function isCooperative(game: Game): boolean {
  return (
    game.mechanics.includes("Cooperative Game") &&
    !NOT_FULLY_COOPERATIVE.some((mechanic) => game.mechanics.includes(mechanic))
  );
}

/** Two sections of four groups each, so it shows fewer games in each group. */
const COOP_GAMES_PER_GROUP = 5;

export function coopForTwo(games: Game[]): GameList {
  const pool = games.filter(
    (game) => isCooperative(game) && game.min_players <= 2 && game.max_players >= 2
  );
  const chosen = rank(pool.filter((game) => game.bestwith.includes(2)));
  const isShort = ({ game }: ListedGame) => hasPlayingTime(game) && game.playing_time <= 60;
  const groups = (part: ListedGame[]) => groupByComplexity(part, COOP_GAMES_PER_GROUP);
  return {
    sections: withoutGaps([
      { heading: "An hour or less", groups: groups(chosen.filter(isShort)) },
      { heading: "Longer evenings", groups: groups(chosen.filter((g) => !isShort(g))) },
    ]),
    total: chosen.length,
    pool: newestEditions(pool).length,
  };
}

export function soloForBeginners(games: Game[]): GameList {
  const pool = games.filter((game) => game.recommendedwith.includes(1) && hasPlayingTime(game));
  const chosen = rank(pool.filter((game) => game.complexity <= 2));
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
          createGroup("Good alone, a little longer", others.filter((g) => !isQuick(g)), limit),
        ],
      },
    ]),
    total: chosen.length,
    pool: newestEditions(pool).length,
  };
}

/** The games most like one, as the finder matches them, with the lighter and shorter ones first. */
export function lighterGamesLike(games: Game[], like: Game): GameList {
  const traitsOf = (game: Game) => [...new Set([...game.categories, ...game.mechanics])];
  const traitCounts = new Map<string, number>();
  for (const trait of games.flatMap(traitsOf)) {
    traitCounts.set(trait, (traitCounts.get(trait) ?? 0) + 1);
  }
  const likeTraits = traitsOf(like).sort((a, b) => traitCounts.get(a)! - traitCounts.get(b)!);

  // Playing together or against each other makes a different evening, whatever else is shared
  const candidates = newestEditions(
    games.filter(
      (game) =>
        hasPlayingTime(game) &&
        nameWithoutEdition(game.name) !== nameWithoutEdition(like.name) &&
        isCooperative(game) === isCooperative(like)
    )
  );
  const matches = findSimilarGames(games, like, candidates).map((game) => ({
    game,
    isBestForWeight: false,
    likeness: {
      complexityGap: roundTo(game.complexity - like.complexity, 1),
      sharedTraits: likeTraits.filter((trait) => traitsOf(game).includes(trait)),
    },
  }));

  const lighter = matches.filter((m) => m.likeness.complexityGap <= -0.5);
  const isShort = (m: ListedGame) => m.game.playing_time <= 90;
  const similarWeight = matches.filter((m) => Math.abs(m.likeness.complexityGap) < 0.5);
  return {
    sections: withoutGaps([
      {
        heading: "The games",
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
    total: lighter.length + similarWeight.length,
    pool: candidates.length,
  };
}
