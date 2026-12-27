import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { distance, LEAST_DISTANCE, placeDots, PLOT_HEIGHT } from "./rulebook-chart.ts";
import {
  median,
  playText,
  sortRows,
  toRow,
  WORDS_PER_MINUTE_ALOUD,
  type Rulebook,
} from "./rulebooks.ts";

const books: Rulebook[] = JSON.parse(
  readFileSync(new URL("../data/rulebooks.json", import.meta.url), "utf8")
);
const rows = books.map(toRow);

test("every rulebook has the facts that the page shows", () => {
  assert.equal(new Set(books.map((book) => book.name)).size, books.length);
  for (const book of books) {
    assert.ok(book.words > 0 && book.words % 10 === 0, book.name);
    assert.match(book.rulebook, /^https:\/\//, book.name);
    assert.doesNotMatch(book.rulebook + book.timeSource, /boardgamegeek/, book.name);
    const hasRange = book.minMinutes! > 0 && book.maxMinutes! >= book.minMinutes!;
    const hasTimeEach = book.minutesEach! > 0 && book.maxPlayers! > 0;
    assert.ok(hasRange !== hasTimeEach, book.name);
  }
});

test("the page's main claim is true: no rulebook takes longer to read than its game to play", () => {
  for (const row of rows) assert.ok(row.share < 1, row.name);
});

test("the claim also holds when the rules are read aloud", () => {
  for (const row of rows) {
    assert.ok(row.words / WORDS_PER_MINUTE_ALOUD < row.playMinutes, row.name);
  }
});

test("a time for each player counts for a full table", () => {
  const row = toRow({
    name: "A",
    words: 2380,
    minutesEach: 30,
    maxPlayers: 5,
    rulebook: "",
    timeSource: "",
  });
  assert.equal(row.playMinutes, 150);
  assert.equal(row.readMinutes, 10);
  assert.equal(playText(row), "30 a player");
});

test("the table sorts both ways, with ties by name", () => {
  const byShare = sortRows(rows, "share", true);
  assert.ok(byShare.every((row, i) => i === 0 || byShare[i - 1].share >= row.share));
  const byTime = sortRows(rows, "playMinutes", false);
  assert.ok(
    byTime.every(
      (row, i) =>
        i === 0 ||
        byTime[i - 1].playMinutes < row.playMinutes ||
        byTime[i - 1].name.localeCompare(row.name, "en") < 0
    )
  );
});

test("the median works for odd and even numbers of values", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});

test("every dot is on the chart, near its own playing time, and can be told from the others", () => {
  const dots = placeDots(rows);
  assert.equal(dots.length, rows.length);
  for (const [i, dot] of dots.entries()) {
    assert.ok(dot.y > 0 && dot.y < PLOT_HEIGHT && dot.x > 0 && dot.x < 100, dot.row.name);
    assert.ok(Math.abs(dot.shift) <= 12, `${dot.row.name} is ${dot.shift} pixels off`);
    for (const other of dots.slice(i + 1)) {
      assert.ok(distance(dot, other) >= LEAST_DISTANCE, `${dot.row.name} and ${other.row.name}`);
    }
  }
});
