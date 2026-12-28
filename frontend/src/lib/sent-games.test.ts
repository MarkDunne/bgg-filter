import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findGames, MAIN_QUESTIONS, type Answers, type FinderGame } from "./evening-finder.ts";
import { readSentGames, sentAddress, sentMessage, sentQuery, sentTitle } from "./sent-games.ts";
import { slugify } from "./slugify.ts";

const games: FinderGame[] = JSON.parse(
  readFileSync(new URL("../data/finder-games.json", import.meta.url), "utf8")
);
const namesIn = (query: string) => readSentGames(query, games).games.map((sent) => sent.match.game.name);

test("every game has a name of its own in an address", () => {
  const slugs = new Set(games.map(({ name }) => slugify(name)));
  assert.equal(slugs.size, games.length);
  assert.ok(!slugs.has(""));
});

test("the friends see the three games that were sent, in the same order", () => {
  const tables = MAIN_QUESTIONS.reduce<Answers[]>(
    (all, { id, options }) =>
      all.flatMap((table) => [table, ...options.map(({ value }) => ({ ...table, [id]: value }))]),
    [{}]
  );
  for (const answers of tables) {
    const first = findGames(games, answers).picks.map(({ game }) => game.name);
    // Also after the sender put one aside, which the friends' browsers don't know
    for (const aside of [[], [first[1]]]) {
      const names = findGames(games, answers, aside).picks.map(({ game }) => game.name);
      const query = sentQuery(answers, names);
      const sent = readSentGames(query, games);
      assert.deepEqual(sent.games.map(({ match }) => match.game.name), names, query);
      assert.deepEqual(sent.games.map(({ number }) => number), [1, 2, 3]);
      assert.deepEqual(sent.answers, answers);
    }
  }
});

test("the message numbers the games and ends with their address", () => {
  const answers = { players: "4", time: "60", evening: "any", draw: 7 };
  const names = ["Azul", "Cascadia", "Splendor"];
  assert.equal(
    sentMessage("https://example.com", answers, names),
    `Which game should we play?
1. Azul
2. Cascadia
3. Splendor

Reply with a number. What each one is like:
https://example.com/what-board-game-should-i-play/these-three?players=4&time=60&evening=any&games=azul.cascadia.splendor&utm_source=friend`
  );
  assert.ok(sentMessage("", answers, names).endsWith(sentAddress("", answers, names)));
  assert.equal(sentTitle(names), "Azul, Cascadia or Splendor?");
  assert.equal(sentTitle(["Azul"]), "Azul?");
});

test("a changed address shows only games of ours, each with its own number", () => {
  assert.deepEqual(namesIn(""), []);
  assert.deepEqual(namesIn("games=<b>.%F0%9F.nothing"), []);
  assert.deepEqual(namesIn("games=azul.azul.azul"), ["Azul"]);
  assert.equal(namesIn("games=azul.cascadia.splendor.codenames").length, 3);
  assert.deepEqual(
    readSentGames("players=4&games=gone.azul", games).games.map(({ number }) => number),
    [2]
  );
  assert.deepEqual(namesIn("players=9&games=azul.codenames"), ["Codenames"]);
});
