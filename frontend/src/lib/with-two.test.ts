import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { FinderGame } from "./evening-finder.ts";
import { whatChangesWithTwo } from "./with-two.ts";

const games: FinderGame[] = JSON.parse(
  readFileSync(new URL("../data/finder-games.json", import.meta.url), "utf8")
);
const groups = whatChangesWithTwo(games);
const listed = groups.flatMap((group) => group.games);

test("each game is made for more than two, and its sentence is about two", () => {
  for (const { name, text } of listed) {
    const game = games.find((other) => other.name === name)!;
    assert.ok(game.minPlayers <= 2 && game.maxPlayers > 2, name);
    assert.match(text, /\btwo\b/i, name);
    assert.doesNotMatch(text, /[{}]/, name);
  }
});

test("no game is there twice, and none stands above another", () => {
  assert.equal(new Set(listed.map(({ name }) => name)).size, listed.length);
  for (const group of groups) {
    const names = group.games.map(({ name }) => name);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, "en")), group.heading);
  }
});

test("each game leads to its own page and to its rulebook", () => {
  for (const { name, page, source } of listed) {
    const { sources, rulebook } = games.find((other) => other.name === name)!;
    assert.ok([...sources, rulebook].includes(page.url), name);
    assert.equal(source.url, rulebook, name);
    assert.match(source.text, /^Rulebook( in [A-Z][a-z]+)?$/, name);
  }
});

test("a game whose facts are for one edition says which", () => {
  for (const { name, edition } of listed) {
    const { note } = games.find((other) => other.name === name)!;
    assert.equal(Boolean(edition), /\bedition\b/.test(note ?? ""), name);
  }
});

test("nothing here comes from BoardGameGeek", () => {
  for (const file of ["./with-two.ts", "../components/with-two.tsx"]) {
    const code = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(code, /data\/games\.json|\/games(\.ts)?"/, file);
  }
});
