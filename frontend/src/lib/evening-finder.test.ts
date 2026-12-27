import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  answersFromAddress,
  answersToAddress,
  EXTRA_QUESTIONS,
  findGames,
  MAIN_QUESTIONS,
  rulesText,
  timeText,
  type Answers,
  type FinderGame,
} from "./evening-finder.ts";

const text = readFileSync(new URL("../data/finder-games.json", import.meta.url), "utf8");
const games: FinderGame[] = JSON.parse(text);
const findGame = (name: string) => games.find((game) => game.name === name)!;

/** Every combination of answers, each question also left open. */
function everyTable(): Answers[] {
  return [...MAIN_QUESTIONS, ...EXTRA_QUESTIONS].reduce<Answers[]>(
    (tables, { id, options }) =>
      tables.flatMap((table) => [table, ...options.map(({ value }) => ({ ...table, [id]: value }))]),
    [{}]
  );
}

test("nothing in the data comes from BoardGameGeek", () => {
  assert.doesNotMatch(text, /boardgamegeek|geekdo|\bbgg\b/i);
});

test("every table gets three different games that its players can play", () => {
  for (const answers of everyTable()) {
    const { picks } = findGames(games, answers);
    const table = JSON.stringify(answers);
    assert.equal(new Set(picks.map(({ game }) => game.name)).size, 3, table);
    for (const { game } of picks) {
      if (!answers.players) continue;
      const players = Number(answers.players);
      assert.ok(game.minPlayers <= players, `${game.name} for ${table}`);
      assert.ok(game.maxPlayers >= players || game.orMore, `${game.name} for ${table}`);
    }
  }
});

test("a pick never hides what it misses, and comes only when too few games fit", () => {
  for (const answers of everyTable()) {
    const { picks, fits, fitCount } = findGames(games, answers);
    const full = picks.filter((m) => m.misses.length === 0 && m.unknowns.length === 0);
    assert.equal(full.length, Math.min(3, fitCount), JSON.stringify(answers));
    assert.equal(fits.length, fitCount - full.length);
    for (const { game, misses } of picks) {
      const limit = Number(answers.time);
      if (limit && game.maxMinutes !== null && game.maxMinutes > limit) {
        assert.ok(misses.length > 0, `${game.name} for ${JSON.stringify(answers)}`);
      }
    }
  }
});

test("games without a rules length stay in sight when someone asks for short rules", () => {
  const { unsure } = findGames(games, { players: "4", time: "60", rules: "15" });
  assert.ok(unsure.some(({ game }) => game.ruleWords === null));
  assert.ok(unsure.every(({ unknowns }) => unknowns.length > 0));
});

test("when nothing fits, one pick keeps the time and another the kind of evening", () => {
  const answers: Answers = { players: "8", time: "20", evening: "puzzle" };
  const { picks, fitCount } = findGames(games, answers);
  assert.equal(fitCount, 0);
  assert.ok(picks.some(({ game }) => game.maxMinutes! <= 20));
  assert.ok(picks.some(({ game }) => game.evenings.includes("puzzle")));
});

test("a time per player counts everyone at the table", () => {
  const agricola = (players: string) =>
    findGames([findGame("Agricola")], { players, time: "60" }).picks[0].misses.length;
  assert.equal(agricola("2"), 0);
  assert.equal(agricola("4"), 1);
});

test("missing facts read as not known", () => {
  assert.equal(timeText(findGame("Everdell")), "time not known");
  assert.equal(rulesText(findGame("Azul")), "length not known");
});

test("answers survive the address, and anything else in it is ignored", () => {
  const answers: Answers = { players: "10", time: "evening", evening: "clash", youngest: "8" };
  assert.deepEqual(answersFromAddress(answersToAddress(answers)), answers);
  assert.deepEqual(answersFromAddress("?players=11&time=abc&name=Sam&evening=any"), {
    evening: "any",
  });
  assert.equal(answersToAddress({}), "");
});
