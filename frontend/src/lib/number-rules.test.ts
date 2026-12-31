import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { FinderGame } from "./evening-finder.ts";
import { NUMBER_RULES_PATHS, numberRules, numberRulesHeading } from "./number-rules.ts";

const games: FinderGame[] = JSON.parse(
  readFileSync(new URL("../data/finder-games.json", import.meta.url), "utf8")
);
const WORDS: Record<number, RegExp> = {
  2: /\btwo\b/i,
  3: /\bthree\b/i,
  4: /\bfour\b/i,
  5: /\bfive\b/i,
};
const finderGame = (name: string) => games.find((other) => other.name === name)!;

for (const path of NUMBER_RULES_PATHS) {
  const part = numberRules(path, games);
  const { players, groups } = part;
  const listed = groups.flatMap((group) => group.games);

  test(`${path}: the part is about the page's number of players`, () => {
    assert.equal(path, `/players/${players}-players`);
    assert.equal(part.heading, numberRulesHeading(path));
    for (const text of [part.heading, part.intro]) assert.match(text, WORDS[players]);
  });

  test(`${path}: each game takes this and other numbers, and its sentence is about this one`, () => {
    for (const { name, text } of listed) {
      const { minPlayers, maxPlayers, exceptPlayers } = finderGame(name);
      assert.ok(minPlayers <= players && maxPlayers >= players && minPlayers < maxPlayers, name);
      assert.ok(!exceptPlayers?.includes(players), name);
      assert.match(text, WORDS[players], name);
      assert.doesNotMatch(text, /[{}]/, name);
    }
  });

  test(`${path}: no game is there twice, and none stands above another`, () => {
    assert.equal(new Set(listed.map(({ name }) => name)).size, listed.length);
    for (const group of groups) {
      const names = group.games.map(({ name }) => name);
      assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, "en")), group.heading);
    }
  });

  test(`${path}: each game leads to its own page and to its rulebook`, () => {
    for (const { name, page, source } of listed) {
      const { sources, rulebook } = finderGame(name);
      assert.ok([...sources, rulebook].includes(page.url), name);
      assert.equal(source.url, rulebook, name);
      assert.match(source.text, /^Rulebook( in [A-Z][a-z]+)?$/, name);
    }
  });

  test(`${path}: a game whose facts are for one edition says which`, () => {
    for (const { name, edition } of listed) {
      const inNote = /\bedition\b/.test(finderGame(name).note ?? "");
      if (inNote) assert.ok(edition || /\bedition\b/i.test(name), name);
      if (edition) assert.ok(inNote, name);
    }
  });
}

test("the page for two is only about games made for more people", () => {
  const { groups } = numberRules("/players/2-players", games);
  for (const { name } of groups.flatMap((group) => group.games)) {
    assert.ok(finderGame(name).maxPlayers > 2, name);
  }
});

test("a page without this part has no heading for it", () => {
  assert.equal(numberRulesHeading("/players/6-players"), undefined);
});

test("nothing here comes from BoardGameGeek", () => {
  for (const file of ["./number-rules.ts", "../components/number-rules.tsx"]) {
    const code = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(code, /data\/games\.json|\/games(\.ts)?"/, file);
  }
});
