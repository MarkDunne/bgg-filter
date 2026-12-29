import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { FinderGame } from "./evening-finder.ts";
import {
  asksWhoLast,
  countWays,
  rulebookLink,
  ruleSentence,
  shuffledIndexes,
  WAYS,
  type FirstPlayerRule,
  type Way,
} from "./first-players.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const rules: FirstPlayerRule[] = JSON.parse(read("../data/first-players.json"));
const finderGames: FinderGame[] = JSON.parse(read("../data/finder-games.json"));
const playful = rules.filter((rule) => rule.way === "playful");
const count = (way: Way, among = rules) => among.filter((rule) => rule.way === way).length;

test("every rulebook has the facts that the page shows", () => {
  assert.equal(new Set(rules.map((rule) => rule.name)).size, rules.length);
  for (const rule of rules) {
    assert.ok(rule.way in WAYS, rule.name);
    assert.match(rule.rulebook, /^https:\/\/[^#]+$/, rule.name);
    assert.doesNotMatch(rule.rulebook, /boardgamegeek/, rule.name);
    assert.ok(rule.page === undefined || rule.page > 0, rule.name);
    assert.equal(Boolean(rule.who), rule.way === "playful", rule.name);
    if (rule.who) assert.match(rule.who, /^[a-z].*[^.]$/, rule.name);
  }
});

test("the page takes nothing from BoardGameGeek", () => {
  for (const file of [
    "../app/who-goes-first-in-board-games/page.tsx",
    "../app/who-goes-first-in-board-games/opengraph-image.tsx",
    "../components/starting-rule.tsx",
  ]) {
    assert.doesNotMatch(read(file), /lib\/games"|data\/games\.json|page-header|seo-footer|boardgamegeek/i, file);
  }
});

test("the page's main claim is true: almost three times as many rulebooks have a playful rule as let the youngest start", () => {
  assert.equal(rules.length, 174);
  assert.equal(count("playful"), 37);
  assert.equal(count("youngest"), 13);
  // The two that its first sentence names
  assert.ok(playful.some((rule) => rule.who === "last petted a cat"));
  assert.ok(playful.some((rule) => rule.who === "last took a nap"));
});

test("about one rulebook in five has a playful rule, and most of those ask who did something last", () => {
  const share = playful.length / rules.length;
  assert.ok(share > 0.19 && share < 0.22, `${share}`);
  assert.equal(playful.filter(asksWhoLast).length, 30);
});

test("chance is the most common way", () => {
  const counts = countWays(rules);
  assert.equal(counts[0].way, "chance");
  assert.ok(counts[0].games > counts[1].games);
});

test("in games for ages 8+ and lower, the youngest starts almost as often as a playful rule decides", () => {
  const ages = new Map(finderGames.map((game) => [game.name, game.age]));
  assert.deepEqual(rules.filter((rule) => !ages.has(rule.name)), []);
  const fromEight = rules.filter((rule) => (ages.get(rule.name) ?? 99) <= 8);
  const youngest = count("youngest", fromEight);
  const byPlay = count("playful", fromEight);
  assert.ok(youngest < byPlay && youngest / byPlay > 0.8, `${youngest} and ${byPlay}`);
});

test("a rule reads as a sentence, and its link opens the right page", () => {
  const rule = { name: "A", way: "playful", rulebook: "https://a.example/a.pdf" } as const;
  assert.equal(ruleSentence({ ...rule, who: "last took a nap" }), "Whoever last took a nap starts.");
  assert.equal(ruleSentence({ ...rule, who: "is the tallest" }), "Whoever is the tallest starts.");
  assert.equal(rulebookLink({ ...rule, page: 3 }), "https://a.example/a.pdf#page=3");
  assert.equal(rulebookLink(rule), "https://a.example/a.pdf");
});

test("a shuffle holds every number once, and each can come first", () => {
  for (const value of [0, 0.5, 0.999]) {
    assert.deepEqual(shuffledIndexes(5, () => value).sort(), [0, 1, 2, 3, 4]);
  }
  const first = new Set(Array.from({ length: 500 }, () => shuffledIndexes(5)[0]));
  assert.equal(first.size, 5);
});
