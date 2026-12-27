import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Game } from "@/types/game";
import { COOPERATIVE_AFTER_ALL, MAINLY_COMPETITIVE, isCooperative } from "./cooperative.ts";
import {
  NOT_ABOUT_ANIMALS,
  NOT_ABOUT_TILE_PLACEMENT,
  NOT_ABOUT_WORKER_PLACEMENT,
  animalGames,
  bestAtEveryLevel,
  bestRatedEditions,
  bestSolo,
  bestWithByComplexity,
  bestWithSix,
  coopForTwo,
  cooperativeGames,
  firstOfEachSeries,
  gamesLike,
  soloForBeginners,
  tilePlacementGames,
  workerPlacementForTwo,
  type GameList,
} from "./game-lists.ts";
import { createDefaultFilters, filterGames } from "./filter-games.ts";
import { keepCountsOnBox } from "./player-counts.ts";

// The real data, so run these after a data update too
const rawGames: Game[] = JSON.parse(
  readFileSync(new URL("../data/games.json", import.meta.url), "utf8")
);
const games = rawGames.map((game) => ({
  ...game,
  bestwith: keepCountsOnBox(game.bestwith, game),
  recommendedwith: keepCountsOnBox(game.recommendedwith, game),
}));
const arkNova = games.find((game) => game.name === "Ark Nova")!;

const LISTS: Record<string, (from: Game[]) => GameList> = {
  "worker placement for 2": workerPlacementForTwo,
  "co-op for 2": coopForTwo,
  "solo for beginners": soloForBeginners,
  "games like Ark Nova": (from) => gamesLike(from, arkNova),
  solo: bestSolo,
  "3 players": (from) => bestWithByComplexity(from, 3),
  "5 players": (from) => bestWithByComplexity(from, 5),
  "6 players": bestWithSix,
  cooperative: cooperativeGames,
  "tile placement": tilePlacementGames,
  animals: animalGames,
};
const groupsOf = (list: GameList) => list.sections.flatMap((section) => section.groups);
const shown = (list: GameList) => groupsOf(list).flatMap((group) => group.games);

test("every list shows enough games, each once and in one edition", () => {
  for (const [name, build] of Object.entries(LISTS)) {
    const found = shown(build(games)).map((listed) => listed.game);
    assert.ok(found.length >= 8, `${name} has ${found.length}`);
    assert.equal(firstOfEachSeries(bestRatedEditions(found)).length, found.length, name);
  }
});

test("a list that shrinks keeps its page, without empty groups", () => {
  // Twenty-five small sets of 40 games, which leave a few in each list, or one, or none
  for (const [name, build] of Object.entries(LISTS)) {
    const totals = Array.from({ length: 25 }, (_, start) => {
      const list = build(games.filter((game, i) => i % 25 === start || game === arkNova));
      assert.ok(groupsOf(list).every((group) => group.games.length > 0), name);
      assert.ok(list.sections.every((section) => section.groups.length > 0), name);
      assert.equal(list.total === 0, list.sections.length === 0, name);
      return list.total;
    });
    const { total } = build(games);
    assert.ok(totals.some((few) => few > 0 && few < total), `${name}: ${totals}`);
  }
});

test("the two-player lists hold only games voted best with two", () => {
  for (const build of [workerPlacementForTwo, coopForTwo]) {
    const list = build(games);
    assert.ok(shown(list).every(({ game }) => game.bestwith.includes(2)));
  }
  const [short, long] = coopForTwo(games).sections;
  const times = (section: typeof short) =>
    section.groups.flatMap((group) => group.games.map((listed) => listed.game.playing_time));
  assert.ok(times(short).every((time) => time > 0 && time <= 60));
  assert.ok(times(long).every((time) => time === 0 || time > 60));
});

test("games that only have the label are left out", () => {
  const cases = [
    [coopForTwo, MAINLY_COMPETITIVE],
    [cooperativeGames, MAINLY_COMPETITIVE],
    [workerPlacementForTwo, NOT_ABOUT_WORKER_PLACEMENT],
    [tilePlacementGames, NOT_ABOUT_TILE_PLACEMENT],
    [animalGames, NOT_ABOUT_ANIMALS],
  ] as const;
  for (const [build, leftOut] of cases) {
    for (const [id, name] of leftOut) {
      const game = games.find((other) => other.id === id);
      if (!game) continue; // It has left the top games
      assert.ok(game.name.startsWith(name), `${id} is ${game.name}, not ${name}`);
      // Alone, so that a long group can't hide it
      assert.equal(build([{ ...game, bestwith: [2] }]).total, 0, name);
    }
  }
});

test("the filter for cooperative games keeps the page's promise, for games that join later too", () => {
  const filters = {
    ...createDefaultFilters([1, 10]),
    paretoFilter: "all" as const,
    mechanics: ["Cooperative Game"],
  };
  const listed = filterGames(games, filters);
  assert.deepEqual(new Set(listed), new Set(games.filter(isCooperative)));
  assert.ok(listed.length > 100 && shown(cooperativeGames(games)).every(({ game }) => isCooperative(game)));
  for (const [id, name] of COOPERATIVE_AFTER_ALL) {
    const game = games.find((other) => other.id === id);
    if (game) assert.ok(game.name === name && isCooperative(game), name);
  }

  const joins = (...mechanics: string[]) =>
    filterGames([{ ...arkNova, mechanics }], filters).length === 1;
  assert.ok(joins("Cooperative Game", "Dice Rolling"));
  assert.ok(!joins("Cooperative Game", "Traitor Game"));
  assert.ok(!joins("Cooperative Game", "Take That"));
  assert.ok(!joins("Dice Rolling"));
});

test("the player pages hold only games voted best with their number, in the right group", () => {
  const byCount = [
    [1, bestSolo(games)],
    [3, bestWithByComplexity(games, 3)],
    [5, bestWithByComplexity(games, 5)],
    [6, bestWithSix(games)],
  ] as const;
  for (const [count, list] of byCount) {
    assert.ok(shown(list).every(({ game }) => game.bestwith.includes(count)), `${count}`);
  }
  // Heaviest first for solo, and lightest first for the others
  const firstWeights = (list: GameList) => groupsOf(list).map((g) => g.games[0].game.complexity);
  const solo = firstWeights(byCount[0][1]);
  assert.deepEqual(solo, solo.toSorted((a, b) => b - a));
  const five = firstWeights(byCount[2][1]);
  assert.deepEqual(five, five.toSorted((a, b) => a - b));

  const [deeper, light] = groupsOf(bestWithSix(games));
  const show = (value: number) => Number(value.toFixed(2));
  assert.ok(deeper.games.every(({ game }) => show(game.complexity) >= 2));
  assert.ok(light.games.every(({ game }) => show(game.complexity) < 2));
});

test("the home page's table has exactly the games with a Goldilocks Score of 1", () => {
  const found = shown(bestAtEveryLevel(games)).map(({ game }) => game);
  assert.equal(found.length, games.filter((game) => game.goldilocks_score === 1).length);
  assert.ok(found.length >= 5);
  for (const [index, game] of found.entries()) {
    assert.ok(index === 0 || game.complexity >= found[index - 1].complexity, game.name);
    assert.ok(
      !games.some((o) => o.bayesaverage > game.bayesaverage && o.complexity <= game.complexity),
      game.name
    );
  }
});

test("no two pages open with more than half the same games", () => {
  const firstTen = Object.entries(LISTS).map(
    ([name, build]) => [name, shown(build(games)).slice(0, 10).map(({ game }) => game.id)] as const
  );
  for (const [i, [name, ids]] of firstTen.entries()) {
    for (const [other, otherIds] of firstTen.slice(i + 1)) {
      const both = ids.filter((id) => otherIds.includes(id)).length;
      assert.ok(both <= 5, `${name} and ${other} share ${both}`);
    }
  }
});

test("solo games for beginners are easy and good alone", () => {
  for (const { game } of shown(soloForBeginners(games))) {
    assert.ok(game.complexity <= 2 && game.recommendedwith.includes(1), game.name);
  }
});

test("the mark goes to games that nothing in the list beats on both counts, as shown", () => {
  const show = (value: number) => Number(value.toFixed(2));
  for (const build of [workerPlacementForTwo, soloForBeginners]) {
    const list = build(games);
    const all = shown(list);
    assert.equal(all.length, list.total);
    for (const { game, isBestForWeight } of all) {
      const isBeaten = all.some(
        ({ game: other }) =>
          show(other.bayesaverage) > show(game.bayesaverage) &&
          show(other.complexity) <= show(game.complexity)
      );
      if (isBestForWeight) assert.ok(!isBeaten, game.name);
      if (isBeaten) assert.ok(!isBestForWeight, game.name);
    }
    assert.ok(all.some((listed) => listed.isBestForWeight));
  }
});

test("games like Ark Nova start with the closest, and each has something to say for it", () => {
  const list = gamesLike(games, arkNova);
  const names = shown(list).map(({ game }) => game.name);
  assert.ok(names.every((name) => !name.startsWith("Ark Nova")));
  assert.ok(names.slice(0, 5).includes("Terraforming Mars") && names.slice(0, 5).includes("Sanctuary"));
  for (const { game, likeness } of shown(list)) {
    assert.ok(likeness!.shared.length > 0 && likeness!.sharedCount > 0, game.name);
  }
  const lighter = groupsOf(list).find((group) => group.heading.startsWith("Lighter, and"))!;
  for (const { game, likeness } of lighter.games) {
    assert.ok(likeness!.complexityGap <= -0.5 && game.playing_time <= 90, game.name);
  }
});

test("only the best rated edition of a game is kept", () => {
  const edition = (name: string, bayesaverage: number) => ({ name, bayesaverage }) as Game;
  const kept = bestRatedEditions([
    edition("Dominion", 7.4),
    edition("Dominion: Second Edition", 7.5),
    edition("Agricola (Revised Edition)", 7.6),
    edition("Agricola", 7.7),
    edition("The Lord of the Rings: The Card Game – Revised Core Set", 7.2),
    edition("The Lord of the Rings: The Card Game", 7.4),
    edition("The Lord of the Rings: Journeys in Middle-Earth", 7.5),
  ]);
  assert.deepEqual(
    kept.map((game) => game.name),
    [
      "Dominion: Second Edition",
      "Agricola",
      "The Lord of the Rings: The Card Game",
      "The Lord of the Rings: Journeys in Middle-Earth",
    ]
  );
});

test("only the first box of a series is kept, and a shared licence isn't a series", () => {
  const named = (name: string) => ({ name }) as Game;
  const kept = firstOfEachSeries(
    [
      "Aeon's End: Legacy",
      "Aeon's End",
      "MicroMacro: Crime City",
      "MicroMacro: Crime City – Full House",
      "Star Wars: Rebellion",
      "Star Wars: The Clone Wars",
      "Pandemic Legacy: Season 1",
      "Pandemic Legacy: Season 2",
    ].map(named)
  );
  assert.deepEqual(
    kept.map((game) => game.name),
    ["Aeon's End: Legacy", "MicroMacro: Crime City", "Star Wars: Rebellion", "Star Wars: The Clone Wars", "Pandemic Legacy: Season 1"]
  );
});
