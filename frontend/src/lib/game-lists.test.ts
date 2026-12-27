import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Game } from "@/types/game";
import {
  coopForTwo,
  lighterGamesLike,
  newestEditions,
  soloForBeginners,
  workerPlacementForTwo,
  type GameList,
} from "./game-lists.ts";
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
  "games like Ark Nova": (from) => lighterGamesLike(from, arkNova),
};
const groupsOf = (list: GameList) => list.sections.flatMap((section) => section.groups);
const shown = (list: GameList) => groupsOf(list).flatMap((group) => group.games);

test("every list shows enough games, each once and in one edition", () => {
  for (const [name, build] of Object.entries(LISTS)) {
    const found = shown(build(games)).map((listed) => listed.game);
    assert.ok(found.length >= 8, `${name} has ${found.length}`);
    assert.equal(newestEditions(found).length, found.length, name);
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
    assert.ok(list.total < list.pool);
    assert.ok(shown(list).every(({ game }) => game.bestwith.includes(2)));
  }
  const [short, long] = coopForTwo(games).sections;
  const times = (section: typeof short) =>
    section.groups.flatMap((group) => group.games.map((listed) => listed.game.playing_time));
  assert.ok(times(short).every((time) => time > 0 && time <= 60));
  assert.ok(times(long).every((time) => time === 0 || time > 60));
});

test("solo games for beginners are easy and good alone", () => {
  for (const { game } of shown(soloForBeginners(games))) {
    assert.ok(game.complexity <= 2 && game.recommendedwith.includes(1), game.name);
  }
});

test("the mark goes to games that nothing in the list beats on both counts", () => {
  const list = workerPlacementForTwo(games);
  const all = shown(list);
  assert.equal(all.length, list.total);
  for (const { game, isBestForWeight } of all) {
    const isBeaten = all.some(
      ({ game: other }) =>
        other.bayesaverage > game.bayesaverage && other.complexity <= game.complexity
    );
    assert.equal(isBestForWeight, !isBeaten, game.name);
  }
});

test("games like Ark Nova leave it out, share something with it and keep to their group", () => {
  const list = lighterGamesLike(games, arkNova);
  assert.ok(shown(list).every(({ game }) => !game.name.startsWith("Ark Nova")));
  assert.ok(shown(list).every(({ likeness }) => likeness!.sharedTraits.length > 0));
  for (const { game, likeness } of groupsOf(list)[0].games) {
    assert.ok(likeness!.complexityGap <= -0.5 && game.playing_time <= 90, game.name);
  }
});

test("only the newest edition of a game is kept", () => {
  const edition = (name: string, yearpublished: number) => ({ name, yearpublished }) as Game;
  const kept = newestEditions([
    edition("Dominion", 2008),
    edition("Dominion: Second Edition", 2016),
    edition("Agricola (Revised Edition)", 2016),
    edition("Agricola", 2007),
    edition("Century: Golem Edition", 2017),
    edition("Century: Spice Road", 2017),
  ]);
  assert.deepEqual(
    kept.map((game) => game.name),
    [
      "Dominion: Second Edition",
      "Agricola (Revised Edition)",
      "Century: Golem Edition",
      "Century: Spice Road",
    ]
  );
});
