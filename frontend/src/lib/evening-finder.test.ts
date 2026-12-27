import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  answersFromAddress,
  answersToAddress,
  EXTRA_QUESTIONS,
  DRAWS,
  findGames,
  gamePage,
  MAIN_QUESTIONS,
  parsePutAside,
  playersText,
  rulesText,
  SHORT_FINDERS,
  shortQuestions,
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

test("a game that fits the time says so when reading its rules would break it", () => {
  const [cascadia] = findGames([findGame("Cascadia")], { players: "4", time: "45" }).picks;
  assert.deepEqual(cascadia.misses, []);
  assert.match(cascadia.firstTime!, /10 minutes more/);
  const [relaxed] = findGames([findGame("Cascadia")], { players: "4", time: "60" }).picks;
  assert.equal(relaxed.firstTime, null);
});

test("asking for a deep game gives only deep ones, or says that a pick isn't", () => {
  for (const answers of everyTable()) {
    if (!answers.depth) continue;
    for (const { game, misses } of findGames(games, answers).picks) {
      const fits = game.depths.some((depth) => depth === answers.depth);
      assert.ok(fits || misses.length > 0, `${game.name} for ${JSON.stringify(answers)}`);
    }
  }
  const heavy: Answers = { players: "4", time: "evening", evening: "clash", depth: "deep" };
  const { picks, fits } = findGames(games, heavy);
  const all = [...picks, ...fits].map(({ game }) => game.name);
  assert.ok(all.includes("Root") && all.includes("Brass: Birmingham"));
  assert.ok(!all.includes("Catan"));
});

test("every game has a reason and a depth, and notes only for numbers it can be played with", () => {
  for (const { name, why, depths, tableNotes = [], ...game } of games) {
    assert.match(why, /^[A-Z].*\.$/, name);
    assert.ok(depths.length > 0, name);
    const noted = tableNotes.flatMap(({ players }) => players);
    assert.equal(new Set(noted).size, noted.length, `${name} has two notes for one number`);
    for (const players of noted) {
      assert.ok(players >= game.minPlayers && (players <= game.maxPlayers || game.orMore), name);
    }
    for (const { text } of tableNotes) assert.match(text, /\.$/, name);
  }
});

test("a game that is thin with this many people says so, and never counts as a fit when it fails there", () => {
  for (const answers of everyTable()) {
    for (const { game, tableNote, misses, missedOn } of findGames(games, answers).picks) {
      const note = game.tableNotes?.find(({ players }) => players.includes(Number(answers.players)));
      const fails = note !== undefined && note.fit <= -1.5;
      assert.equal(missedOn.includes("players"), fails, `${game.name} for ${JSON.stringify(answers)}`);
      assert.equal(tableNote?.isWarning ?? false, !fails && note !== undefined && note.fit < 0);
      assert.doesNotMatch([tableNote?.text, ...misses].join(), /[{}]/);
    }
  }
});

test("a game for small children is no fit for a table without them", () => {
  const dragomino = (youngest?: string) =>
    findGames([findGame("Dragomino")], { players: "4", youngest }).picks[0].misses.length;
  assert.deepEqual([dragomino("6"), dragomino(), dragomino("adult")], [0, 1, 1]);
});

test("a game whose length we don't know isn't sent to a table that is surely too short of time", () => {
  const dune = (time: string) => findGames([findGame("Dune: Imperium")], { players: "3", time }).picks[0];
  assert.match(dune("20").misses.join(), /Probably longer than your 20 minutes/);
  assert.deepEqual([dune("120").misses.length, dune("120").unknowns.length], [0, 1]);
  assert.deepEqual([dune("evening").misses.length, dune("evening").unknowns.length], [0, 0]);
});

test("putting a pick aside brings one new game, and undoing it brings the old one back", () => {
  const names = (answers: Answers, aside: string[]) =>
    findGames(games, answers, aside).picks.map(({ game }) => game.name);
  for (const answers of [{}, { players: "4", time: "60" }, { players: "8", evening: "puzzle" }]) {
    const before = names(answers, []);
    for (const place of [0, 1, 2]) {
      const after = names(answers, [before[place]]);
      assert.equal(after.length, 3);
      assert.ok(!before.includes(after[place]));
      assert.deepEqual(after.toSpliced(place, 1), before.toSpliced(place, 1));
      const again = names(answers, [before[place], after[place]]);
      assert.deepEqual(again.toSpliced(place, 1), before.toSpliced(place, 1));
      assert.ok(![before[place], after[place]].includes(again[place]));
    }
  }
});

test("a game put aside is in no list, and one that would have fitted is named", () => {
  const answers: Answers = { players: "4", time: "60" };
  const { picks, fits, fitCount } = findGames(games, answers);
  const results = findGames(games, answers, [picks[0].game.name, fits[0].game.name, "Twilight Imperium"]);
  const shown = [...results.picks, ...results.fits, ...results.unsure, ...results.close];
  assert.ok(!shown.some(({ game }) => [picks[0], fits[0]].some((m) => m.game.name === game.name)));
  assert.equal(results.fitCount, fitCount - 2);
  assert.deepEqual(results.asideThatFit.sort(), [picks[0].game.name, fits[0].game.name].sort());
  assert.equal(findGames(games, answers, games.map(({ name }) => name)).picks.length, 0);
});

test("a saved list survives, and a broken one is dropped", () => {
  const saved = [{ name: "Azul", why: "have" }, { name: "Catan", why: "no" }] as const;
  assert.deepEqual(parsePutAside(JSON.stringify(saved)), saved);
  assert.deepEqual(parsePutAside(JSON.stringify([...saved, saved[0], { name: 3 }, null])), saved);
  for (const text of ["", "{", "{}", "null", '"Azul"']) assert.deepEqual(parsePutAside(text), []);
});

test("a surprise changes with every draw, repeats in a shared address, and fits the table", () => {
  const seen = new Set<string>();
  for (let draw = 1; draw <= 60; draw++) {
    const answers: Answers = { players: "4", time: "60", evening: "any", draw };
    const shared = answersFromAddress(answersToAddress(answers));
    const { picks } = findGames(games, answers);
    assert.deepEqual(findGames(games, shared).picks, picks);
    for (const { game, misses } of picks) {
      assert.deepEqual(misses, []);
      seen.add(game.name);
    }
  }
  assert.ok(seen.size >= 30, `only ${seen.size} games in 60 surprises`);
});

test("a game for two or four is never suggested to three", () => {
  const quoridor = findGame("Quoridor");
  assert.equal(playersText(quoridor), "2 or 4 players");
  assert.equal(findGames([quoridor], { players: "3" }).picks.length, 0);
  assert.equal(findGames([quoridor], { players: "4" }).picks.length, 1);
});

test("a small table with two hours or more isn't sent a short game, unless it came to laugh", () => {
  for (const answers of everyTable()) {
    const long = answers.time === "120" || answers.time === "evening";
    if (!long || !answers.players || Number(answers.players) > 4) continue;
    if (answers.evening === "party" || answers.evening === "any" || answers.depth || answers.youngest) continue;
    for (const { game, misses } of findGames(games, answers).picks) {
      if (misses.length > 0 || game.maxMinutes === null) continue;
      assert.ok(game.maxMinutes >= 40, `${game.name} for ${JSON.stringify(answers)}`);
    }
  }
});

test("a game that can be played only once ranks below the same game without that limit", () => {
  const unlock = findGame("Unlock!");
  const lasting: FinderGame = { ...unlock, name: "Lasting", playedOnce: undefined };
  const { picks } = findGames([unlock, lasting], { players: "4", time: "120" });
  assert.deepEqual(picks.map(({ game }) => game.name), ["Lasting", "Unlock!"]);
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
  assert.equal(answersFromAddress("?evening=any&draw=7").draw, 7);
  for (const address of ["?draw=7", "?evening=clash&draw=7", `?evening=any&draw=${DRAWS + 1}`]) {
    assert.equal(answersFromAddress(address).draw, undefined);
  }
  assert.equal(answersToAddress({}), "");
});

test("above a list, the finder asks three questions that the page hasn't answered", () => {
  const asked = (path: string) => shortQuestions(SHORT_FINDERS[path]).map(({ id }) => id);
  assert.deepEqual(asked("/"), ["players", "time", "depth"]);
  assert.deepEqual(asked("/players/5-players"), ["time", "depth", "evening"]);
  assert.deepEqual(asked("/complexity/heavy"), ["players", "time", "evening"]);
  assert.deepEqual(asked("/mechanic/cooperative-game"), ["players", "time", "depth"]);
  for (const [path, { given }] of Object.entries(SHORT_FINDERS)) {
    const questions = asked(path);
    assert.equal(questions.length, 3, path);
    assert.ok(questions.every((id) => given[id] === undefined), path);
    assert.ok(findGames(games, given).fitCount >= 3, path);
  }
});

test("every game leads to one page, and never to a missing one", () => {
  for (const game of games) assert.ok(gamePage(game), game.name);
  assert.equal(gamePage(findGame("Wingspan"))!.text, "View on stonemaiergames.com");
  assert.equal(gamePage(findGame("Sky Team"))!.text, "View its rulebook");
});
