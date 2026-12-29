import type { Filters, Game } from "@/types/game";
import { createDefaultFilters, filterGames } from "./filter-games.ts";
import {
  NOT_ABOUT_ANIMALS,
  NOT_ABOUT_TILE_PLACEMENT,
  NOT_ABOUT_WORKER_PLACEMENT,
  type GameList,
} from "./game-lists.ts";

/*
 * Chooses the games that a list page names in its first sentence: the best rated, an easy one and
 * a quick one. They come from the page's own games by fixed rules, so they follow each data update.
 * The words after a name are ours, and have to be true of any game that their rule can pick.
 *
 * If a pick looks silly, change the rule. If it's only a wrong label, add the game to WRONG_EXAMPLES.
 */

export interface OpeningPick {
  name: string;
  /** Follows the name in brackets: "two players only". */
  note?: string;
  /** Follows the name, and the note: "is easy to learn". */
  says: string;
}

type Field = "categories" | "mechanics";
type Fits = (game: Game) => boolean;

/** An easy or quick game has to be good as well. About half of the top 1,000 have this rating. */
const WELL_RATED = 7;

/** A game that can take this many minutes is no first suggestion. It's named last, with its time. */
const LONG_GAME = 180;

/** Where this share of a page's games is easy, or quick, saying so of one of them tells nothing. */
const NEARLY_ALL = 0.8;

/**
 * BoardGameGeek labels everything that a game touches on. Beyond this many labels, one of them says
 * little about the game: Brass: Birmingham has 15 mechanics, but nobody would call it a tile game.
 */
const MAX_LABELS: Record<Field, number> = { mechanics: 11, categories: 6 };

/** How far down the ratings we look for a game that is really about the page's label. */
const TOP_FEW = 5;

/** These describe the whole game, however many other labels it has. */
const ALWAYS_THE_POINT = new Set([
  "Cooperative Game",
  "Solo / Solitaire Game",
  "Scenario / Mission / Campaign Game",
]);

/** Games that have the label, but that players wouldn't think of as an example. */
export const WRONG_EXAMPLES: Record<string, ReadonlyMap<number, string>> = {
  Animals: NOT_ABOUT_ANIMALS,
  "Tile Placement": NOT_ABOUT_TILE_PLACEMENT,
  "Worker Placement": NOT_ABOUT_WORKER_PLACEMENT,
  "Area Majority / Influence": new Map([
    [115746, "War of the Ring: Second Edition"], // You take places by force, not by a majority
    [187645, "Star Wars: Rebellion"], // The same
    [162886, "Spirit Island"], // You defend the island together
    [418059, "SETI"], // A space race, where majorities are one small part
  ]),
  "Territory Building": new Map([
    [115746, "War of the Ring: Second Edition"], // You conquer, and build nothing
    [162886, "Spirit Island"], // You drive settlers out
  ]),
  "Variable Set-up": new Map([
    [115746, "War of the Ring: Second Edition"], // The armies always start in the same places
  ]),
  Civilization: new Map([
    [220308, "Gaia Project"], // You settle planets, and no people grows through the ages
  ]),
  "Deck, Bag, and Pool Building": new Map([
    [366013, "Heat: Pedal to the Metal"], // A race, with nearly the same cards from start to finish
  ]),
  Economic: new Map([
    [163412, "Patchwork"], // A puzzle for two that you pay for with buttons
  ]),
  Income: new Map([
    [172287, "Champions of Midgard"], // You fight monsters for glory
  ]),
  "Variable Player Powers": new Map([
    [414317, "Harmonies"], // Only in a variant
  ]),
  "Industry / Manufacturing": new Map([
    [258779, "Planet Unknown"], // A puzzle of tiles on a planet
  ]),
  "Dice Rolling": new Map([
    [148949, "Istanbul"], // You walk around a market, and dice matter in two of its places
  ]),
  "Take That": new Map([
    [182028, "Through the Ages"], // You build a civilization, and attacks are one small part
    [25613, "Through the Ages"], // The older edition
    [316554, "Dune: Imperium"], // You send agents out and build a deck. The same goes for its cards
    [167791, "Terraforming Mars"], // You make a planet fit to live on, and few cards hurt anyone
    [187645, "Star Wars: Rebellion"], // One side hunts for the other's hidden base
    [421006, "The Lord of the Rings: Duel for Middle-earth"], // You draft cards from a shared row
    [169786, "Scythe"], // You build an economy, and fight a few times at most
    [36218, "Dominion"], // You build a deck, and in many games nobody has an attack
    [209418, "Dominion"], // The newer edition
  ]),
};

/** What is sold under this name isn't enough for all the players that BoardGameGeek gives it. */
export const NEEDS_ANOTHER_BOX: ReadonlyMap<number, string> = new Map([
  [277659, "Final Girl Core Box"], // Needs a Feature Film box
  [40834, "Dominion: Intrigue"], // Since 2016, needs Dominion or its base cards
  [121288, "Dixit: Journey"], // Now sold as cards alone, for use with Dixit
  [295564, "Unmatched Game System"], // The whole series, and no box of its own
  [366161, "Wingspan Asia"], // Enough for two. More players need Wingspan
  [77423, "The Lord of the Rings: The Card Game"], // The box of 2011, enough for two. The revised one seats four
  [243, "Advanced Squad Leader"], // A rulebook, to use with a module that has the maps and counters
  [463, "Magic: The Gathering"], // Each player brings a deck
  [387866, "Star Wars: Unlimited"], // The same. A starter box has two
]);

/** Without this, "Just One is easier than most of these" sounds like "only one is easier". */
const NOTES: ReadonlyMap<number, string> = new Map([[254640, "a party game"]]);

/** BoardGameGeek leaves "Pandemic" out of the names of these. */
const FAMILIES: ReadonlyMap<string, string> = new Map([
  ["Iberia", "Pandemic"],
  ["Fall of Rome", "Pandemic"],
  ["Reign of Cthulhu", "Pandemic"],
]);

const byRating = (a: Game, b: Game) => b.bayesaverage - a.bayesaverage;

const isNearlyAll = (games: Game[], fits: Fits) =>
  games.filter(fits).length >= NEARLY_ALL * games.length;

/** "Pandemic Legacy: Season 1" and "Pandemic" are one family. So are two games of one licence. */
function isSameFamily(a: string, b: string): boolean {
  const [short, long] = [a, b]
    .map((name) => (FAMILIES.get(name) ?? name).split(/:| [–-] | \(/)[0].toLowerCase())
    .sort((x, y) => x.length - y.length);
  return long === short || long.startsWith(`${short} `);
}

/** A legacy game or a heavy campaign takes many evenings, whatever its time says about one. */
const isOneEvening: Fits = (game) =>
  !game.mechanics.includes("Legacy Game") &&
  !(game.mechanics.includes("Scenario / Mission / Campaign Game") && game.complexity >= 3.5);

/** What a group should know. Memoir '44 seats four, but its players recommend it only with two. */
function fewPlayersNote({ max_players, recommendedwith }: Game): string | undefined {
  if (max_players === 1) return "one player only";
  if (max_players === 2) return "two players only";
  if (recommendedwith.length === 0 || recommendedwith.some((count) => count > 2)) return undefined;
  if (!recommendedwith.includes(2)) return "best with one player";
  return recommendedwith.includes(1) ? "best with one or two players" : "best with two players";
}

/** BoardGameGeek gives a playing time of 0 where it has none. */
const takesAtMost =
  (minutes: number): Fits =>
  (game) =>
    game.playing_time > 0 && game.playing_time <= minutes;

/** As the page shows it, so that no "2.00" counts as under 2. */
const isUnder =
  (complexity: number): Fits =>
  (game) =>
    Number(game.complexity.toFixed(2)) < complexity;

function hoursOf(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return minutes % 60 === 0 ? `${hours} hours` : `over ${hours} hours`;
}

/** The first rule that finds a game wins. */
interface Rule {
  fits: Fits;
  says: string;
}

function easyRules(games: Game[]): Rule[] {
  const harderThan = (game: Game) =>
    games.filter((other) => other.complexity > game.complexity).length;
  return [
    ...[
      { fits: isUnder(2), says: "is easy to learn" },
      { fits: isUnder(2.75), says: "is fairly easy to learn" },
    ].filter(({ fits }) => !isNearlyAll(games, fits)),
    {
      fits: (game) => harderThan(game) >= 0.75 * games.length,
      says: "is easier than most of these",
    },
  ];
}

function quickRules(games: Game[]): Rule[] {
  if (isNearlyAll(games, takesAtMost(30))) {
    return [{ fits: takesAtMost(20), says: "takes 20 minutes or less" }];
  }
  if (isNearlyAll(games, takesAtMost(60))) {
    return [{ fits: takesAtMost(30), says: "takes half an hour or less" }];
  }
  return [
    { fits: takesAtMost(60), says: "fits in an hour" },
    { fits: takesAtMost(90), says: "fits in an hour and a half" },
    { fits: takesAtMost(120), says: "fits in two hours" },
  ];
}

/**
 * Up to three of a page's games, in the order to name them. A page with fewer games names fewer,
 * and one without games names none. `label` is what the page is about, if that is a label.
 *
 * `forFewPlayers` is for a page about playing alone or with two. On the others, a game that three
 * can't play suits few readers. It's named only if it's the best rated, or if nothing else is left.
 */
export function pickGames(
  games: Game[],
  label?: { field: Field; name: string },
  forFewPlayers = false
): OpeningPick[] {
  const ranked = games.toSorted(byRating);
  const examples = ranked.filter(
    (game) => !NEEDS_ANOTHER_BOX.has(game.id) && !(label && WRONG_EXAMPLES[label.name]?.has(game.id))
  );
  const suitsGroup: Fits = (game) => forFewPlayers || game.max_players > 2;
  const pick = (game: Game, says: string): OpeningPick => {
    const note = (!forFewPlayers && fewPlayersNote(game)) || NOTES.get(game.id);
    return { name: game.name, ...(note && { note }), says };
  };
  const isAboutLabel: Fits = (game) =>
    !label ||
    ALWAYS_THE_POINT.has(label.name) ||
    game[label.field].length <= MAX_LABELS[label.field];

  const isInTopFew: Fits = (game) => ranked.indexOf(game) < TOP_FEW;
  const best = examples.find((game) => isAboutLabel(game) && isInTopFew(game)) ?? examples[0];
  if (!best) return [];

  let praise = "is highly rated";
  if (best === ranked[0]) praise = "is the best rated";
  else if (isInTopFew(best)) praise = "is among the five best rated here";
  const takesLong: Fits = (game) => game.playing_time >= LONG_GAME;
  const isLong = takesLong(best) && !isNearlyAll(games, takesLong);
  if (isLong) praise += `, but can take ${hoursOf(best.playing_time)}`;

  const others: OpeningPick[] = [];
  /** Names the best rated game that fits, unless its family is named already. False if none does. */
  const add = (rules: Rule[], candidates: Game[]): boolean => {
    const taken = [best.name, ...others.map((other) => other.name)];
    const free = candidates.filter((game) => !taken.some((name) => isSameFamily(name, game.name)));
    for (const { fits, says } of rules) {
      const game = free.find(fits);
      if (game) {
        others.push(pick(game, says));
        return true;
      }
    }
    return false;
  };
  const suitable = examples.filter(suitsGroup);
  const good = suitable.filter((game) => isAboutLabel(game) && game.bayesaverage >= WELL_RATED);
  add(easyRules(games), good);
  add(quickRules(games), good.filter(isOneEvening));
  const anyOther = [{ fits: () => true, says: "is worth a look too" }];
  while (others.length < 2 && (add(anyOther, suitable) || add(anyOther, examples))) continue;

  const first = pick(best, praise);
  return isLong ? [...others, first] : [first, ...others];
}

/** For a page that lists what these filters leave. */
export function pickForPage(games: Game[], filters: Partial<Filters>): OpeningPick[] {
  const defaults = createDefaultFilters([0, 10]);
  const listed = filterGames(games, { ...defaults, paretoFilter: "all", ...filters });
  const label = (["categories", "mechanics"] as const)
    .map((field) => ({ field, name: filters[field]?.[0] }))
    .find((found): found is { field: Field; name: string } => found.name !== undefined);
  const forFewPlayers =
    (filters.playerCount ?? 3) <= 2 || label?.name === "Solo / Solitaire Game";
  return pickGames(listed, label, forFewPlayers);
}

/** For a "games like" page, whose list starts with the closest match. */
export function pickMatches(list: GameList): OpeningPick[] {
  const matches = list.sections
    .flatMap((section) => section.groups.flatMap((group) => group.games))
    .filter((match) => !NEEDS_ANOTHER_BOX.has(match.game.id));
  const picks: OpeningPick[] = [];
  for (const { fits, says } of [
    { fits: () => true, says: "is the closest match" },
    {
      fits: (match: (typeof matches)[number]) => (match.likeness?.complexityGap ?? 0) <= -0.5,
      says: "is easier to learn",
    },
    {
      fits: (match: (typeof matches)[number]) => takesAtMost(60)(match.game),
      says: "fits in an hour",
    },
  ]) {
    const match = matches.find(
      (found) => fits(found) && !picks.some((pick) => isSameFamily(pick.name, found.game.name))
    );
    if (match) picks.push({ name: match.game.name, says });
  }
  return picks;
}
