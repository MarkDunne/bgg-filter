import assert from "node:assert/strict";
import { test } from "node:test";
import type { Filters } from "@/types/game";
import { activeFilters, describeNames } from "./active-filters.ts";
import { createDefaultFilters } from "./filter-games.ts";

const none = createDefaultFilters([1, 10]);
const labels = (filters: Filters, anchorName: string | null = null) =>
  activeFilters(filters, none, anchorName).map((filter) => filter.label);

const everything: Filters = {
  ...none,
  playerCount: 4,
  bestPlayersOnly: true,
  maxPlayTime: 90,
  complexityRange: [2, 3.1],
  ratingRange: [7, 10],
  yearFilter: "2020+",
  categories: ["Fantasy", "Economic"],
  mechanics: ["I Cut, You Choose"],
  sortBy: "yearpublished",
};

test("every filter that is on has a name, the page's own and the default tier included", () => {
  assert.deepEqual(labels(none), ["Goldilocks & Near"]);
  assert.deepEqual(labels({ ...none, paretoFilter: "all" }), []);
  assert.deepEqual(labels(everything), [
    "Best with 4 players",
    "Up to 90 min",
    "Complexity 2.0–3.1",
    "Rating 7.0–10.0",
    "2020s (2020+)",
    "Fantasy",
    "Economic",
    "I Cut, You Choose",
    "Goldilocks & Near",
    "Newest first",
  ]);
});

test("taking filters off one by one leaves the others alone, and ends with none", () => {
  let filters = everything;
  for (let left = labels(filters).length; left > 0; left--) {
    const [first, ...others] = activeFilters(filters, none, null);
    filters = { ...filters, ...first.off };
    assert.deepEqual(labels(filters), others.map((filter) => filter.label));
  }
  assert.deepEqual(filters, { ...none, paretoFilter: "all" });
});

test("a search or a game to match names what really applies", () => {
  // Both set the default tier aside, and a search has its own order
  assert.deepEqual(labels({ ...none, search: "catan", sortBy: "bayesaverage" }), []);
  assert.deepEqual(labels({ ...none, likeGameId: 13, sortBy: "similarity" }, "Catan"), ["Like Catan"]);
});

test("a pressed quick view shows its own filter", () => {
  const filters: Filters = { ...none, playerCount: 2, bestPlayersOnly: true, maxPlayTime: 90 };
  const quick = activeFilters(filters, none, null).filter((filter) => filter.isQuickView);
  assert.deepEqual(quick.map((filter) => filter.key), ["playerCount"]);
});

test("a page about one mechanic says whether games need all the chosen names or any of them", () => {
  const page: Filters = { ...none, mechanics: ["Tile Placement"] };
  const describe = (mechanics: string[], categories: string[] = [], on = page) =>
    describeNames({ ...on, mechanics, categories }, on);
  assert.equal(describe(["Tile Placement"]), null);
  assert.equal(
    describe(["Tile Placement", "Deck, Bag, and Pool Building"]),
    "both “Tile Placement” and “Deck, Bag, and Pool Building”"
  );
  assert.equal(
    describe(["Tile Placement", "Income"], ["Economic"]),
    "all of these: “Economic”, “Tile Placement” and “Income”"
  );
  // Without its own
  assert.equal(describe(["Income"], ["Economic"]), null);
  assert.equal(describe(["Income", "Contracts", "Bribery"]), "“Income”, “Contracts” or “Bribery”");
  assert.equal(
    describe(["Income", "Contracts"], ["Economic"]),
    "“Economic”, and with “Income” or “Contracts”"
  );
  // On a page that is about something else
  assert.equal(describe(["Income", "Contracts"], [], { ...none, playerCount: 2 }), null);
});
