import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  answersFromAddress,
  answersText,
  answersToAddress,
  CLOSE_ENOUGH,
  DRAWS,
  EXTRA_QUESTIONS,
  findGames,
  findSwaps,
  gamePage,
  MAIN_QUESTIONS,
  match,
  pageLanguage,
  parsePutAside,
  plainName,
  playersText,
  QUESTIONS,
  rulesText,
  sameFamily,
  SHORT_FINDERS,
  shortQuestions,
  sourceText,
  timeText,
  type Answers,
  type FinderGame,
  type Match,
  type QuestionId,
} from "./evening-finder.ts";

const text = readFileSync(new URL("../data/finder-games.json", import.meta.url), "utf8");
const games: FinderGame[] = JSON.parse(text);
const findGame = (name: string) => games.find((game) => game.name === name)!;

/** Every combination of answers, each question also left open. */
const everyTable = [...MAIN_QUESTIONS, ...EXTRA_QUESTIONS].reduce<Answers[]>(
  (tables, { id, options }) =>
    tables.flatMap((table) => [table, ...options.map(({ value }) => ({ ...table, [id]: value }))]),
  [{}]
);

/** What the finder says to each of these tables. Worked out once, because there are 11,000 of them. */
const everyResult = everyTable.map((answers) => {
  const { picks, fits, close, fitCount, isFarOff, suitYoungestCount } = findGames(games, answers);
  return { answers, picks, fitCount, isFarOff, suitYoungestCount, moreFits: fits.length, closeCount: close.length };
});

/**
 * A few games that stay the same however many are added, for tests that name the picks. Tests on
 * all games check what has to be true of any number of them.
 */
const FEW = [
  "7 Wonders", "Agricola", "Azul", "Between Two Cities", "Bomb Busters", "Brass: Birmingham", "Calico",
  "Captain Sonar", "Cascadia", "Codenames", "Cosmic Encounter", "Decrypto", "Dixit", "Dune: Imperium",
  "Hot Streak", "Isle of Skye", "Just One", "Magic Maze", "Marvel Champions: The Card Game", "Mysterium",
  "Outfoxed!", "Paleo", "Pandemic", "Railroad Ink", "Root", "Spirit Island", "Spyfall", "Sushi Go Party!",
  "Terraforming Mars", "Welcome To…",
].map(findGame);

test("nothing in the data comes from BoardGameGeek", () => {
  assert.doesNotMatch(text, /boardgamegeek|geekdo|\bbgg\b/i);
});

test("a game's labels are words that other games have too, each once", () => {
  const counts = new Map<string, number>();
  for (const tag of games.flatMap(({ tags }) => tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  for (const { name, tags } of games) {
    assert.ok(tags.length > 0, name);
    assert.equal(new Set(tags).size, tags.length, name);
    for (const tag of tags) assert.ok(counts.get(tag)! >= 3, `only ${counts.get(tag)} with "${tag}": ${name}`);
  }
});

test("labels that are only shown change nobody's three games", () => {
  for (const { name, tags, shownOnly } of games) {
    for (const tag of shownOnly ?? []) assert.ok(tags.includes(tag), `${name}: ${tag}`);
  }
  const without = games.map((game) => ({ ...game, tags: game.tags.filter((tag) => !game.shownOnly?.includes(tag)), shownOnly: undefined }));
  for (const { answers, picks } of everyResult) {
    assert.deepEqual(findGames(without, answers).picks.map((m) => m.game.name), picks.map((m) => m.game.name), JSON.stringify(answers));
  }
});

test("the finder chooses without the two texts that the browser gets later", () => {
  const without = games.map((game) => ({ ...game, line: "", why: "" }));
  everyResult.filter((_, index) => index % 20 === 0).forEach(({ answers, picks }) => {
    const names = findGames(without, answers).picks.map(({ game }) => game.name);
    assert.deepEqual(names, picks.map(({ game }) => game.name), answersToAddress(answers));
  });
});

test("those two texts are short enough for React to serve them in their place", () => {
  for (const { name, line, why } of games) {
    for (const part of [line, why]) {
      const served = `<span>${part.replace(/[&<>"']/g, "&#x27;")}</span>`;
      assert.ok(Buffer.byteLength(served) < 500, `${name}: ${part}`); // See GameText
    }
  }
});

test("every table gets three different games that its players can play", () => {
  for (const { answers, picks } of everyResult) {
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
  for (const { answers, picks } of everyResult) {
    if (!answers.depth) continue;
    for (const { game, misses } of picks) {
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
  for (const { answers, picks } of everyResult) {
    for (const { game, tableNote, misses, missedOn } of picks) {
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
  const untimed = { ...findGame("Dune: Imperium"), minMinutes: null, maxMinutes: null };
  const dune = (time: string) => findGames([untimed], { players: "3", time }).picks[0];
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

/** Names that begin alike without a family behind them. Decided one by one, so extend it with care. */
const ONLY_A_NAME_IN_COMMON = ["Cthulhu", "Descent", "Detective", "Dune", "Magic", "Mind", "Skull", "Star Wars", "The Lord of the Rings"];

test("games of one family are listed as one, and somebody has decided on every name that begins alike", () => {
  const same = (a: string, b: string) => sameFamily({ name: a }, { name: b });
  for (const [a, b] of [
    ["Codenames", "Codenames: Duet"],
    ["The Crew: Mission Deep Sea", "The Crew: The Quest for Planet Nine"],
    ["Dune: Imperium", "Dune: Imperium – Uprising"],
    ["Clank!: Catacombs", "Clank! In! Space!: A Deck-Building Adventure"],
    ["Wingspan", "Wyrmspan"],
    ["Welcome To…", "Welcome to the Moon"],
    ["Skull", "Skull"],
  ]) {
    assert.ok(same(a, b) && same(b, a), `${a} and ${b}`);
  }
  for (const [a, b] of [
    ["Star Wars: Rebellion", "Star Wars: Outer Rim"],
    ["The Lord of the Rings: Duel for Middle-earth", "The Lord of the Rings: The Card Game"],
    ["Dune", "Dune: Imperium"],
    ["Dune: War for Arrakis", "Dune: Imperium – Uprising"],
    ["The Mind", "Mind MGMT: The Psychic Espionage “Game”"],
    ["Skull", "Skull King"],
    ["Magic Maze", "Magic: The Gathering"],
    ["Azul", "Calico"],
  ]) {
    assert.ok(!same(a, b) && !same(b, a), `${a} and ${b}`);
  }
  const front = (name: string) => plainName(name.split(":")[0]);
  const isDecided = (name: string) => ONLY_A_NAME_IN_COMMON.some((start) => plainName(name).startsWith(plainName(start)));
  for (const { name: a } of games) {
    for (const { name: b } of games) {
      if (a === b || !front(b).startsWith(front(a)) || same(a, b)) continue;
      assert.ok(isDecided(a) && isDecided(b), `Are ${a} and ${b} one family? See FAMILIES in evening-finder.ts`);
    }
  }
});

test("no table gets two games of one family, unless nothing else fits it", () => {
  for (const { answers, picks } of everyResult) {
    const alike = picks.filter((m) => picks.some((other) => other !== m && sameFamily(m.game, other.game)));
    if (alike.length === 0) continue;
    const table = `${alike.map(({ game }) => game.name)} for ${JSON.stringify(answers)}`;
    assert.ok(alike.every(({ misses }) => misses.length === 0), table);
    const { fits } = findGames(games, answers);
    assert.ok(fits.every(({ game }) => picks.some((pick) => sameFamily(pick.game, game))), table);
  }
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

test("the numbers of players read as spans, with the gaps left out", () => {
  const playersOf = (minPlayers: number, maxPlayers: number, more: Partial<FinderGame> = {}) =>
    playersText({ ...findGame("Azul"), minPlayers, maxPlayers, ...more });
  assert.equal(playersOf(1, 1), "1 player");
  assert.equal(playersOf(2, 2), "2 players");
  assert.equal(playersOf(2, 4), "2–4 players");
  assert.equal(playersOf(4, 8, { orMore: true }), "4–8+ players");
  assert.equal(playersOf(2, 4, { exceptPlayers: [3] }), "2 or 4 players");
  assert.equal(playersOf(1, 6, { exceptPlayers: [5] }), "1–4 or 6 players");
  assert.equal(playersOf(2, 8, { exceptPlayers: [4, 7] }), "2–3 or 5–6 or 8 players");
});

test("nobody who plays alone hears that a game needs more than one of them", () => {
  for (const { name, minPlayers, why } of games) {
    if (minPlayers === 1) assert.doesNotMatch(why, /more than one of you/i, name);
  }
  const escape = findGame("Escape: The Curse of the Temple");
  assert.equal(match(escape, { players: "1" })!.tableNote, null);
  assert.match(match(escape, { players: "3" })!.tableNote!.text, /more than one of you/);
});

test("a game for two or four is never suggested to three", () => {
  const quoridor = findGame("Quoridor");
  assert.equal(playersText(quoridor), "2 or 4 players");
  assert.equal(findGames([quoridor], { players: "3" }).picks.length, 0);
  assert.equal(findGames([quoridor], { players: "4" }).picks.length, 1);
});

test("a small table with two hours or more isn't sent a short game, unless it came to laugh", () => {
  for (const { answers, picks } of everyResult) {
    const long = answers.time === "120" || answers.time === "evening";
    if (!long || !answers.players || Number(answers.players) > 4) continue;
    if (answers.evening === "party" || answers.evening === "any" || answers.depth || answers.youngest) continue;
    for (const { game, misses } of picks) {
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
  for (const { answers, picks, moreFits, fitCount } of everyResult) {
    const full = picks.filter((m) => m.misses.length === 0 && m.unknowns.length === 0);
    assert.equal(full.length, Math.min(3, fitCount), JSON.stringify(answers));
    assert.equal(moreFits, fitCount - full.length);
    for (const { game, misses } of picks) {
      const limit = Number(answers.time);
      const longest = game.minutesEach !== null ? game.minutesEach * Number(answers.players) : game.maxMinutes ?? 0;
      if (limit && longest > limit) {
        assert.ok(misses.length > 0, `${game.name} for ${JSON.stringify(answers)}`);
      }
    }
  }
});

test("when nothing fits, one pick keeps the time and another the kind of evening", () => {
  const keeps = (question: QuestionId) => (m: Match) => !m.missedOn.includes(question);
  const { picks, fitCount } = findGames(FEW, { players: "8", time: "20", evening: "puzzle" });
  assert.equal(fitCount, 0);
  assert.ok(picks.some(keeps("time")) && picks.some(keeps("evening")));
  // Any table gets both, as long as we have both near what it asked. With a child, a pick may go to its age.
  let tables = 0;
  for (const { answers, picks, fitCount } of everyResult) {
    if (fitCount > 0 || !answers.time || !answers.evening || answers.evening === "any" || answers.youngest) continue;
    const near = games.map((game) => match(game, answers)).filter((m) => m !== null && m.distance <= CLOSE_ENOUGH);
    if (!near.some((m) => keeps("time")(m!)) || !near.some((m) => keeps("evening")(m!))) continue;
    assert.ok(picks.some(keeps("time")) && picks.some(keeps("evening")), JSON.stringify(answers));
    tables++;
  }
  assert.ok(tables > 0);
});

test("when nothing fits a deep table, the picks are the nearest and not light games", () => {
  const TABLES: Answers[] = [
    { players: "4", time: "60" },
    { players: "3", time: "45" },
    { players: "3", time: "45", evening: "together" },
    { players: "4", time: "evening", evening: "party" },
    { players: "4", time: "evening", youngest: "10" },
  ];
  for (const some of [FEW, games]) {
    for (const table of TABLES) {
      const { picks } = findGames(some, { ...table, depth: "deep" });
      for (const { game } of picks) assert.notEqual(game.depths[0], "easy", `${game.name} for ${JSON.stringify(table)}`);
    }
    // One that a child of ten can play, and deep ones that are nearly right for them
    const withChild = findGames(some, { ...TABLES[4], depth: "deep" });
    assert.ok(withChild.suitYoungestCount >= 1);
    assert.ok(withChild.picks.filter(({ game }) => game.depths.includes("deep")).length >= 2);
  }
  const names = (answers: Answers) =>
    findGames(FEW, { depth: "deep", ...answers }).picks.map(({ game }) => game.name);
  // Bomb Busters fits the time. Marvel Champions can take twice as long, so it comes after it.
  assert.deepEqual(names(TABLES[2]).slice(0, 2), ["Bomb Busters", "Marvel Champions: The Card Game"]);
  assert.ok(names(TABLES[3]).includes("Cosmic Encounter"));
  assert.deepEqual(names(TABLES[4]), ["Isle of Skye", "Agricola", "Terraforming Mars"]);
  assert.ok(!findGames(games, { players: "3", time: "20", depth: "deep" }).picks.some(({ game }) => game.name === "Dune: Imperium"));
});

test("two to six people who want a deep game get three that fit", () => {
  for (const players of ["2", "3", "4", "5", "6"]) {
    for (const time of [undefined, "evening"]) {
      const { picks } = findGames(games, { players, time, depth: "deep" });
      assert.ok(picks.every(({ misses }) => misses.length === 0), `${players} people, time ${time}`);
    }
  }
});

test("nobody is offered a contest for a team game, a duel that needs a crowd, or quiet for a crowd that didn't ask", () => {
  const names = (answers: Answers) => findGames(games, answers).picks.map(({ game }) => game.name);
  const six = findGames(games, { players: "6", time: "evening", evening: "together", depth: "deep" });
  assert.ok(six.picks.every(({ game }) => game.evenings.includes("together")), six.picks.map(({ game }) => game.name).join());
  assert.ok(!names({ players: "2", time: "120", evening: "clash", depth: "deep" }).includes("Power Grid"));
  assert.ok(!names({ time: "60", evening: "clash", depth: "medium" }).includes("Captain Sonar"));
  for (const players of ["8", "9", "10"]) {
    const { picks } = findGames(games, { players });
    assert.ok(picks.every(({ game }) => game.evenings[0] !== "puzzle"), players);
    assert.equal(findGames(games, { players, time: "60", evening: "puzzle" }).picks[0].evening, "puzzle");
  }
});

test("one of the three always suits the youngest player, also after a game was put aside", () => {
  for (const { answers, picks } of everyResult) {
    const youngest = Number(answers.youngest);
    if (!youngest) continue;
    const suitsChild = ({ game }: { game: FinderGame }) =>
      game.age !== null && game.age <= youngest && !(youngest > 10 && game.tags.includes("children"));
    assert.ok(picks.some(suitsChild), JSON.stringify(answers));
    const forChild = picks.filter(suitsChild).map(({ game }) => game.name);
    // With nine people or more, Hot Streak is all that we have for a child of six.
    if (forChild.length > 1 || (youngest === 6 && Number(answers.players) >= 9)) continue;
    assert.ok(findGames(games, answers, forChild).picks.some(suitsChild), `${JSON.stringify(answers)} without ${forChild}`);
  }
});

test("it is counted how many picks the youngest is old enough for, and only when an age was given", () => {
  for (const { answers, picks, suitYoungestCount } of everyResult) {
    const youngest = Number(answers.youngest);
    // A game for small children is none for a child of twelve, whatever the box says
    const oldEnough = picks.filter(({ game }) =>
      game.age !== null && game.age <= youngest && !(youngest > 10 && game.tags.includes("children")));
    assert.equal(suitYoungestCount, youngest ? oldEnough.length : 0, JSON.stringify(answers));
  }
  const count = (youngest?: string) => findGames(FEW, { players: "4", time: "60", evening: "together", youngest }).suitYoungestCount;
  assert.deepEqual(["6", "8", "adult", undefined].map(count), [1, 3, 0, 0]);
  // We don't know the age on the box of Between Two Cities, so it isn't counted.
  assert.equal(findGames([findGame("Between Two Cities")], { players: "6", youngest: "6" }).suitYoungestCount, 0);
});

test("a box age counts for more the further it is above the child's, and never without a child", () => {
  const farOff = (name: string, youngest?: string) =>
    findGames([findGame(name)], { players: "4", youngest }).picks[0].distance;
  const root = ["6", "8", "10", "12", "adult", undefined].map((youngest) => farOff("Root", youngest));
  assert.deepEqual(root, [20, 11.25, 6, 2.5, 0, 0]);
  assert.ok(farOff("Azul", "6") < farOff("Codenames", "6") && farOff("Codenames", "6") < farOff("Agricola", "6"));
  // We don't know the age on this box, so for a small child it is no better than one for eight.
  const contest = findGames(games, { players: "7", time: "60", evening: "clash", youngest: "6" });
  assert.ok(contest.picks.every(({ game }) => game.name !== "One Night Ultimate Werewolf"));
});

test("picks that miss something come nearest first, and it is said when even the nearest is far off", () => {
  const isFarOff = (answers: Answers, aside?: string[]) => findGames(FEW, answers, aside).isFarOff;
  assert.ok(isFarOff({ players: "2", time: "20", evening: "party", depth: "deep" }));
  assert.ok(!isFarOff({ players: "4", time: "60", depth: "deep" }));
  assert.ok(!isFarOff({ players: "4", time: "60" }));
  assert.ok(!isFarOff({ players: "4", time: "60", evening: "party", depth: "deep" }, ["Decrypto"]));
  for (const { answers, picks, isFarOff, closeCount } of everyResult) {
    const table = JSON.stringify(answers);
    const distances = picks.map(({ distance }) => distance);
    assert.deepEqual(distances, distances.toSorted((a, b) => a - b), table);
    // The page never says that nothing is close above a list of games that are, or beside a pick that is.
    const nearest = distances.find((distance) => distance > 0);
    assert.equal(isFarOff, nearest !== undefined && nearest > CLOSE_ENOUGH && closeCount === 0, table);
    // Nor once the near ones are put aside
    if (isFarOff || nearest === undefined) continue;
    const names = picks.map(({ game }) => game.name);
    assert.ok(!findGames(games, answers, names).isFarOff, `${table} without ${names}`);
  }
});

test("a game that runs over still warns that its rules take time, and a short read is no number", () => {
  const [root] = findGames([findGame("Root")], { players: "4", time: "60" }).picks;
  assert.deepEqual(root.missedOn, ["time"]);
  assert.match(root.firstTime!, /takes much longer/);
  for (const { picks } of everyResult) {
    for (const { firstTime } of picks) {
      const minutes = firstTime?.match(/about (\d+) minutes/)?.[1];
      if (minutes) assert.ok(Number(minutes) >= 10, firstTime!);
    }
  }
});

test("a game that stops at ten says so to a table of ten or more", () => {
  const card = (name: string, players: string) => {
    const [{ extras, misses, tableNote }] = findGames([findGame(name)], { players }).picks;
    return JSON.stringify([extras, misses, tableNote]);
  };
  for (const { name, maxPlayers, orMore } of games) {
    if (maxPlayers < 10) continue;
    const stops = maxPlayers === 10 && !orMore;
    assert.equal(card(name, "10").includes("For ten at most"), stops, name);
    assert.ok(!stops || !card(name, "10").includes("ten or more"), name);
  }
  assert.doesNotMatch(card("The Resistance", "9"), /ten/);
});

test("a time per player counts everyone at the table", () => {
  const agricola = (players: string) =>
    findGames([findGame("Agricola")], { players, time: "60" }).picks[0].misses.length;
  assert.equal(agricola("2"), 0);
  assert.equal(agricola("4"), 1);
  // The edition on sale takes four at most.
  assert.equal(playersText(findGame("Agricola")), "1–4 players");
});

test("a table counts on its own part of a wide range, and a full one on the top of it", () => {
  const eclipse = (players: string | undefined, time: string) => {
    const [{ distance, misses }] = findGames([findGame("Eclipse: Second Dawn for the Galaxy")], { players, time }).picks;
    return { distance, miss: misses[0] };
  };
  const names = (answers: Answers) => findGames(games, answers).picks.map(({ game }) => game.name);
  assert.match(eclipse("6", "120").miss, /^With six, count on more than your/);
  assert.match(eclipse("2", "120").miss, /^Count on more than your/);
  assert.match(eclipse(undefined, "120").miss, /^Count on more than your/);
  assert.ok(eclipse("6", "60").distance > eclipse("2", "60").distance);
  assert.ok(eclipse("6", "60").distance > eclipse("6", "120").distance);
  for (const depth of [undefined, "medium", "deep"]) {
    for (const evening of [undefined, "party", "together", "puzzle", "build", "clash"]) {
      assert.ok(!names({ players: "6", time: "60", evening, depth }).includes("Eclipse: Second Dawn for the Galaxy"), `${evening} ${depth}`);
      assert.notEqual(names({ players: "6", time: "120", evening, depth })[0], "Eclipse: Second Dawn for the Galaxy");
      assert.ok(!names({ players: "4", time: "60", evening, depth }).includes("Brass: Birmingham"), `${evening} ${depth}`);
      for (const players of ["8", "9", "10"]) {
        for (const time of ["45", "60"]) {
          assert.notEqual(names({ players, time, evening, depth })[0], "Blood on the Clocktower");
        }
      }
    }
  }
});

test("nobody with an hour or less gets Dune: Imperium, which takes longer", () => {
  for (const { answers, picks } of everyResult) {
    if (!["20", "45", "60"].includes(answers.time!)) continue;
    const names = picks.map(({ game }) => game.name);
    assert.ok(!names.includes("Dune: Imperium"), JSON.stringify(answers));
  }
});

test("a game of short rounds fits a short time", () => {
  const spyfall = findGames([findGame("Spyfall")], { players: "6", time: "20", evening: "party" }).picks[0];
  assert.deepEqual(spyfall.misses, []);
});

test("a game without a known time is no nearer to a short evening than others as deep", () => {
  const known = findGame("Agricola");
  const unknown: FinderGame = { ...known, minMinutes: null, maxMinutes: null, minutesEach: null };
  for (const time of ["20", "30", "45", "60"]) {
    const [far, near] = [unknown, known].map((game) => match(game, { players: "4", time })!.distance);
    assert.ok(Math.abs(far - near) < near / 2, `${time} minutes: ${far} and ${near}`);
  }
});

test("nobody with twenty minutes is sent to a deep game first", () => {
  for (const { answers, picks: [{ game }] } of everyResult) {
    if (answers.time !== "20") continue;
    // With a time for each player, somebody who plays alone may get through a deep one
    const longest = game.minutesEach !== null ? game.minutesEach * Number(answers.players ?? 2) : game.maxMinutes ?? Infinity;
    assert.ok(game.depths[0] !== "deep" || longest <= 45, `${JSON.stringify(answers)} ${game.name}`);
  }
});

test("a game made for a few is no answer for a crowd that wants to play together", () => {
  for (const { answers, picks } of everyResult) {
    if (Number(answers.players) < 8 || !answers.players) continue;
    assert.notEqual(picks[0].game.name, "Codenames: Duet", JSON.stringify(answers));
  }
});

test("no reason promises rules in a minute", () => {
  for (const { name, why, line } of games) assert.doesNotMatch(`${why} ${line}`, /takes? a minute/, name);
});

test("missing facts read as not known, and a rulebook that nobody counted isn't mentioned", () => {
  assert.equal(timeText(findGame("Crokinole")), "time not known");
  assert.equal(rulesText(findGame("Azul")), null);
});

test("a closed card gives the time for reading the rules once", () => {
  for (const { picks } of everyResult) {
    for (const { game, firstTime, extras } of picks) {
      const inExtras = extras.some((text) => /min to read/.test(text));
      const inRemark = /Reading the rules takes about/.test(firstTime ?? "");
      assert.equal(Number(inExtras) + Number(inRemark), game.ruleWords === null ? 0 : 1, game.name);
    }
  }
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

test("a card's word for depth agrees with the answer about depth, and the opened card says what it leaves out", () => {
  const agrees: Record<string, RegExp> = { easy: /^(easy to learn|fairly easy)$/, medium: /^some thinking$/, deep: /^(fairly )?deep$/ };
  for (const { answers, picks } of everyResult) {
    if (!answers.depth) continue;
    for (const { game, depth, missedOn } of picks) {
      const where = `${JSON.stringify(answers)} ${game.name}: ${depth}`;
      assert.equal(agrees[answers.depth].test(depth), !missedOn.includes("depth"), where);
    }
  }
  const says = (name: string) => [undefined, "easy", "medium", "deep"].map((depth) => match(findGame(name), { depth })!.depth);
  assert.deepEqual(says("Decrypto"), ["fairly easy", "fairly easy", "some thinking", "fairly easy"]);
  assert.deepEqual(says("Concordia"), ["fairly deep", "fairly deep", "some thinking", "fairly deep"]);
  assert.deepEqual(says("Azul"), Array(4).fill("easy to learn"));
  const side = (name: string, depth?: string) => match(findGame(name), { depth })!.depthSide;
  assert.equal(side("Decrypto", "medium"), "on the easy side");
  assert.equal(side("Concordia", "medium"), "on the deep side");
  for (const [name, depth] of [["Calico", "medium"], ["Decrypto", "easy"], ["Concordia", "deep"], ["Decrypto", undefined]] as const) {
    assert.equal(side(name, depth), null, `${name} for ${depth}`);
  }
});

test("the answers read as words", () => {
  assert.equal(
    answersText({ players: "2", time: "120", evening: "party", depth: "deep", youngest: "8" }),
    "2 players · 2 hours · Laugh a lot · The deeper the better · Youngest is 8"
  );
  assert.equal(answersText({ players: "1" }), "1 player");
  assert.equal(answersText({ players: "10", youngest: "adult" }), "10+ players · All adults");
  assert.equal(answersText({}), "");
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
  assert.equal(gamePage({ ...findGame("Sky Team"), sources: [] })!.text, "View its rulebook");
});

test("a page that isn't in English says so, and an English one goes first", () => {
  const english = "https://www.asmodee.co.uk/products/azul";
  const italian = "https://www.asmodee.it/giochi/azul";
  const game = findGame("Azul");
  assert.equal(gamePage({ ...game, sources: [italian, english] })!.url, english);
  assert.equal(gamePage({ ...game, sources: [italian] })!.text, "View on asmodee.it, in Italian");
  assert.equal(sourceText(italian), "asmodee.it (in Italian)");
  assert.equal(sourceText(english), "asmodee.co.uk");

  // An address in a country's own domain is in that country's language, unless it says otherwise.
  const national = /\.(at|be|ch|cz|de|es|fr|it|nl|pl)$/;
  const saysEnglish = /[/_-](en|eng|gb|us|englisch)(?=[/_.-]|$)/i;
  const ENGLISH_ALL_THE_SAME = [
    "https://en.portalgames.pl/",
    "https://shop.portalgames.pl/",
    "https://pearlgames.be/boardgame/",
    "https://www.hans-im-glueck.de/wp-content/uploads/2023/06/stone_age_rules.pdf",
    "https://www.malz-spiele.de/games_rokoko.htm",
  ];
  for (const { name, sources, rulebook } of games) {
    for (const url of [...sources, ...(rulebook ? [rulebook] : [])]) {
      const { hostname, pathname } = new URL(url);
      if (!national.test(hostname) || saysEnglish.test(pathname)) continue;
      if (ENGLISH_ALL_THE_SAME.some((start) => url.startsWith(start))) continue;
      assert.ok(pageLanguage(url), `${name}: which language is ${url} in? Add it to PAGE_LANGUAGES`);
    }
  }
});

test("a game whose subject isn't for children is far from fitting any child", () => {
  const notForChildren = games.filter((game) => game.notForChildren);
  assert.ok(notForChildren.some((game) => game.name === "Secret Hitler"));
  for (const game of notForChildren) {
    const players = String(game.maxPlayers);
    for (const youngest of ["6", "8", "10", "12"]) {
      const { distance, missedOn } = match(game, { players, youngest })!;
      assert.ok(missedOn.includes("youngest") && distance > CLOSE_ENOUGH, `${game.name} for ${youngest}`);
    }
    assert.ok(!match(game, { players, youngest: "adult" })!.missedOn.includes("youngest"), game.name);
  }
  for (const { answers, picks } of everyResult) {
    if (!Number(answers.youngest)) continue;
    assert.ok(!picks.some(({ game }) => game.notForChildren), JSON.stringify(answers));
  }
});

test("a game of unknown age counts as too old for a child when most games of its depth are", () => {
  for (const game of games.filter(({ age, notForChildren }) => age === null && !notForChildren)) {
    const alike = games.filter(({ age, depths }) => age !== null && depths.join() === game.depths.join());
    for (const youngest of [6, 8, 10, 12]) {
      const { misses, missedOn, unknowns } = match(game, { youngest: String(youngest) })!;
      const olderShare = alike.filter(({ age }) => age! > youngest).length / alike.length;
      const text = `${game.name} for ${youngest}: ${olderShare}`;
      if (missedOn.includes("youngest")) {
        assert.match(misses.join(), /most games like it are for older players/, text);
        assert.ok(olderShare > 0.5, text);
      } else {
        assert.deepEqual(unknowns.filter((unknown) => unknown.includes("age")).length, 1, text);
        assert.ok(olderShare < 0.55, text);
      }
    }
  }
});

test("a note about the number of players shows that number wherever it stands", () => {
  for (const game of games) {
    for (const { players } of game.tableNotes ?? []) {
      for (const number of players) {
        const { tableNote, misses } = match(game, { players: String(number) })!;
        assert.doesNotMatch([tableNote?.text, ...misses].join(" "), /[{}]/, game.name);
      }
    }
  }
});

test("a warning about the number of players puts a game behind one that is as good without it", () => {
  const plain: FinderGame = { ...findGame("Skull"), name: "Plain", maxPlayers: 4, tableNotes: undefined };
  const noted = (fit: number, maxPlayers = 4): FinderGame => ({
    ...plain,
    maxPlayers,
    tableNotes: [{ players: [1, 3], fit, text: "With {n}, something changes." }],
  });
  const score = (game: FinderGame, players = "3") => match(game, { players })!.score;
  assert.equal(score(plain) - score(noted(-0.5)), 1);
  // Alone, it counts once
  const solo = { ...plain, minPlayers: 1 };
  assert.equal(score(solo, "1") - score({ ...noted(-0.5), minPlayers: 1 }, "1"), 0.5);
  // A note that only says what changes doesn't make a game for ten any better for three
  assert.equal(score(noted(0, 10)), score({ ...plain, maxPlayers: 10 }));
  assert.ok(score(noted(0.5, 10)) > score(noted(0, 10)));
});

test("two or three people get no crowd game that a note had lifted", () => {
  const names = (answers: Answers) => findGames(games, answers).picks.map(({ game }) => game.name);
  assert.ok(!names({ players: "2", time: "60", evening: "party" }).includes("6 nimmt!"));
  assert.ok(!names({ players: "2", time: "120", evening: "clash", depth: "medium" }).includes("El Grande"));
  assert.ok(!names({ players: "3", time: "evening", evening: "clash", depth: "deep" }).includes("Molly House"));
  assert.ok(!names({ players: "4", time: "20", evening: "party" }).includes("Codenames"));
});

test("when nothing fits, each change on offer brings three games that fit everything else", () => {
  const nothingFits = everyResult.filter(({ fitCount }) => fitCount === 0);
  for (const { answers } of nothingFits) {
    const swaps = findSwaps(games, answers);
    assert.ok(swaps.length <= 2);
    const { players, time, youngest } = answers;
    // A crowd, or 20 minutes, or a child can ask for things that no single change brings.
    if (Number(players) >= 2 && Number(players) <= 6 && time !== "20" && !youngest) {
      assert.ok(swaps.length > 0, `${answersToAddress(answers)} has no way out`);
    }
    for (const swap of swaps) {
      const where = `${answersToAddress(answers)} with ${swap.to}`;
      // The page promises these games by name, so they have to be the ones that the press brings.
      const after = findGames(games, swap.answers);
      assert.deepEqual(after.picks.map(({ game }) => game.name), swap.picks, where);
      assert.ok(after.picks.length === 3 && after.picks.every((m) => m.misses.length + m.unknowns.length === 0), where);
      assert.equal(after.fitCount, swap.fitCount, where);
      const changed = QUESTIONS.filter(({ id }) => answers[id] !== swap.answers[id]).map(({ id }) => id);
      assert.deepEqual(changed, [swap.question], where);
      assert.ok(["time", "evening", "depth"].includes(swap.question), `${where}: who plays isn't a wish`);
    }
  }
});

test("the smallest change comes first, and giving up the kind of evening comes late", () => {
  const swapsFor = (answers: Answers, given?: Answers) =>
    findSwaps(games, answers, [], given).map(({ from, to }) => `${from} > ${to}`);
  const deepLaughs: Answers = { players: "4", time: "120", evening: "party", depth: "deep" };
  assert.deepEqual(swapsFor(deepLaughs), [
    "The deeper the better > Some thinking",
    "Laugh a lot > Any kind of evening",
  ]);
  // A list page that is about deep games can't offer lighter ones.
  assert.deepEqual(swapsFor(deepLaughs, { depth: "deep" }), ["Laugh a lot > Any kind of evening"]);
  assert.deepEqual(swapsFor({ players: "4", time: "45", evening: "together", depth: "deep" }), [
    "45 min > 1 hour",
    "The deeper the better > Some thinking",
  ]);
});

test("a game put aside isn't promised by a change", () => {
  const answers: Answers = { players: "4", time: "60", evening: "party", depth: "deep" };
  const [first] = findSwaps(games, answers)[0].picks;
  const names = findSwaps(games, answers, [first]).flatMap(({ picks }) => picks);
  assert.ok(names.length > 0 && !names.includes(first));
});
