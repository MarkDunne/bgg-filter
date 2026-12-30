import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Filters, Game } from "@/types/game";
import {
  FILTER_PARAMS,
  appliedFilters,
  withChange,
  changedFilters,
  createDefaultFilters,
  filterGames,
  filtersFromSearchParams,
  filtersToSearchParams,
  hasAttributeFilters,
  needsEveryName,
  staysOnPage,
  withSearch,
} from "./filter-games.ts";
import { keepCountsOnBox } from "./player-counts.ts";
import { PRESETS, togglePreset } from "./presets.ts";
import { createGameSearch } from "./search-games.ts";

// The real data, so run these after a data update too
const rawGames: Game[] = JSON.parse(
  readFileSync(new URL("../data/games.json", import.meta.url), "utf8")
);
const games = rawGames.map((game) => ({
  ...game,
  bestwith: keepCountsOnBox(game.bestwith, game),
  recommendedwith: keepCountsOnBox(game.recommendedwith, game),
}));
const search = createGameSearch(games);
const RATINGS: [number, number] = [1, 10];
const home = createDefaultFilters(RATINGS);
const twoPlayerPage: Filters = {
  ...home,
  playerCount: 2,
  bestPlayersOnly: true,
  paretoFilter: "all",
};

function list(filters: Filters): Game[] {
  const matches = filters.search ? search(filters.search).games : undefined;
  return filterGames(games, filters, 7, hasAttributeFilters(filters, RATINGS), matches);
}
const names = (found: Game[]) => found.map((game) => game.name);
const findGame = (name: string) => games.find((game) => game.name === name)!;
const press = (filters: Filters, ids: string[], page = home) =>
  ids.reduce(
    (current, id) => togglePreset(current, PRESETS.find((p) => p.id === id)!, page, home),
    filters
  );

test("every game is found first by its own name, with the home page's settings", () => {
  for (const game of games) {
    assert.equal(list({ ...home, search: game.name })[0]?.name, game.name);
  }
});

test("search puts the closest title first and forgives accents, signs and typing errors", () => {
  assert.deepEqual(names(list({ ...home, search: "Catan" })), ["Catan"]);
  assert.equal(names(list({ ...home, search: "ticket ride" }))[0], "Ticket to Ride");
  assert.equal(names(list({ ...home, search: "orleans" }))[0], "Orléans");
  assert.equal(names(list({ ...home, search: "brass birmingham" }))[0], "Brass: Birmingham");
  for (const typo of ["Cataan", "Settlers of Catan"]) {
    assert.equal(search(typo).isGuess, true);
    assert.equal(names(list({ ...home, search: typo }))[0], "Catan");
  }
  assert.deepEqual(search("zzzzqqq").games, []);
});

test("search still respects the filters that a visitor chose", () => {
  assert.deepEqual(list({ ...twoPlayerPage, search: "Catan" }), []);
});

test("a search of all games finds what the page hides, and clearing it brings the page back", () => {
  const unfiltered: Filters = { ...home, paretoFilter: "all" };
  const quickGames: Filters = { ...twoPlayerPage, maxPlayTime: 60 };
  for (const before of [twoPlayerPage, quickGames]) {
    const everywhere = { ...withSearch(before, "Catan"), searchAll: true };
    assert.deepEqual(names(list(appliedFilters(everywhere, unfiltered))), ["Catan"]);
    // Another search still covers everything
    const next = withSearch(everywhere, "Azul");
    assert.equal(names(list(appliedFilters(next, unfiltered)))[0], "Azul");

    const cleared = withSearch(next, "");
    assert.deepEqual(cleared, before);
    assert.deepEqual(appliedFilters(cleared, unfiltered), before);
  }
});

test("a page knows when its filters no longer list what its heading promises", () => {
  const cardGames: Filters = { ...home, categories: ["Card Game"], paretoFilter: "all" };
  const light: Filters = { ...home, complexityRange: [1, 2], paretoFilter: "all" };
  const stays: [Partial<Filters>, Filters][] = [
    [{}, twoPlayerPage],
    [{ bestPlayersOnly: false, maxPlayTime: 60, complexityRange: [2, 3] }, twoPlayerPage],
    [{ complexityRange: [1.5, 2] }, light],
    [{ mechanics: ["Worker Placement"] }, cardGames],
    [{ categories: ["Card Game", "Dice"] }, cardGames],
    [{ playerCount: 4, categories: ["Dice"], complexityRange: [3.5, 5] }, home],
  ];
  const leaves: [Partial<Filters>, Filters][] = [
    [{ playerCount: null, bestPlayersOnly: false }, twoPlayerPage],
    [{ playerCount: 4 }, twoPlayerPage],
    [{ complexityRange: [1, 2.2] }, light],
    [{ categories: [] }, cardGames],
    [{ categories: ["Dice"] }, cardGames],
    [{ categories: ["Dice", "Fantasy"], mechanics: ["Worker Placement"] }, cardGames],
  ];
  for (const [change, page] of stays) assert.ok(staysOnPage({ ...page, ...change }, page));
  for (const [change, page] of leaves) assert.ok(!staysOnPage({ ...page, ...change }, page));
});

test("on a page about one mechanic, each category or mechanic added leaves games that have them all", () => {
  const page: Filters = { ...home, mechanics: ["Tile Placement"], paretoFilter: "all" };
  const onPage = (filters: Filters) =>
    filterGames(games, filters, 7, true, undefined, needsEveryName(filters, page));
  const alone = onPage(page);

  const withWorkers: Filters = { ...page, mechanics: ["Tile Placement", "Worker Placement"] };
  const both = onPage(withWorkers);
  assert.ok(both.length > 0 && both.length < alone.length);
  const hasBoth = ({ mechanics }: Game) =>
    mechanics.includes("Tile Placement") && mechanics.includes("Worker Placement");
  assert.equal(both.length, games.filter(hasBoth).length);
  assert.ok(both.every(hasBoth));

  const economic = onPage({ ...withWorkers, categories: ["Economic"] });
  const cityToo = onPage({ ...withWorkers, categories: ["Economic", "City Building"] });
  assert.ok(economic.length < both.length && cityToo.length < economic.length);
  assert.ok(cityToo.every((game) => hasBoth(game) && game.categories.includes("City Building")));
});

test("elsewhere, and without the page's own name, any one of the mechanics is enough", () => {
  const chosen: Partial<Filters> = { mechanics: ["Hand Management", "Worker Placement"] };
  const tiles: Filters = { ...home, mechanics: ["Tile Placement"], paretoFilter: "all" };
  for (const page of [{ ...home, paretoFilter: "all" as const }, twoPlayerPage, tiles]) {
    const filters = { ...page, ...chosen };
    assert.equal(needsEveryName(filters, page), false);
    const fits = ({ mechanics }: Game) => chosen.mechanics!.some((name) => mechanics.includes(name));
    const wanted = list({ ...page, mechanics: [] }).filter(fits);
    assert.equal(list(filters).length, wanted.length);
  }
});

test("the home page's quick views hide games that \"All matching\" shows, best rated first", () => {
  for (const id of ["light", "heavy", "solo"]) {
    const shown = names(list(press(home, [id])));
    const all = names(list({ ...press(home, [id]), paretoFilter: "all" }));
    assert.ok(shown.length > 0 && shown.length < all.length);
    assert.deepEqual(all.slice(0, shown.length), shown);
  }
});

test("a player-count page holds only games voted best at that number, which is on the box", () => {
  for (const count of [1, 2, 3, 4, 5, 6]) {
    const found = list({ ...twoPlayerPage, playerCount: count });
    assert.ok(found.length >= 30, `only ${found.length} games for ${count}`);
    for (const game of found) {
      assert.ok(game.bestwith.includes(count));
      assert.ok(game.min_players <= count && game.max_players >= count);
    }
  }
  assert.ok(!names(list({ ...twoPlayerPage, playerCount: 6 })).some((n) => n.startsWith("Arkham")));
});

test("quick views add up in any order, and each can be turned off alone", () => {
  const both = press(home, ["two-player", "light"]);
  assert.deepEqual(press(home, ["light", "two-player"]), both);
  assert.deepEqual(
    [both.playerCount, both.bestPlayersOnly, both.complexityRange],
    [2, true, [1, 2.2]]
  );
  assert.deepEqual(press(both, ["light"]), press(home, ["two-player"]));
  assert.deepEqual(press(both, ["light", "two-player"]), home);
});

test("a quick view that a page starts with can be turned off there", () => {
  assert.equal(press(twoPlayerPage, ["two-player"], twoPlayerPage).playerCount, null);
  assert.deepEqual(press(twoPlayerPage, ["solo", "solo"], twoPlayerPage), twoPlayerPage);
});

test("filters survive the trip through the address, on every kind of page", () => {
  const categoryPage: Filters = { ...home, categories: ["Card Game"], paretoFilter: "all" };
  const chosen: Partial<Filters>[] = [
    {},
    { search: "Catan", paretoFilter: "pareto-only" },
    { search: "Catan", searchAll: true, maxPlayTime: 60 },
    { playerCount: null, bestPlayersOnly: false },
    { playerCount: 4, bestPlayersOnly: true, maxPlayTime: 60, yearFilter: "2020+" },
    { complexityRange: [2.75, 3.2] },
    { complexityRange: [1, 2.2], ratingRange: [7, 8.5] },
    { categories: [], mechanics: ["I Cut, You Choose", "Worker Placement"] },
    { likeGameId: 13, sortBy: "similarity" },
  ];
  const mediumPage: Filters = { ...home, complexityRange: [2.75, 3.5], paretoFilter: "all" };
  for (const page of [home, twoPlayerPage, categoryPage, mediumPage]) {
    for (const choice of chosen) {
      const filters = { ...page, ...choice };
      const params = filtersToSearchParams(filters, page);
      assert.ok([...params.keys()].every((name) => FILTER_PARAMS.includes(name)));
      const address = params.toString();
      const restored = filtersFromSearchParams(new URLSearchParams(address), page, RATINGS);
      assert.deepEqual(restored, filters, address);
    }
    assert.equal(filtersToSearchParams(page, page).toString(), "");
  }
});

test("a filter set during a search of all games adds to the ones that were set aside", () => {
  const kept: Filters = { ...twoPlayerPage, search: "Catan", searchAll: true };
  const shown = appliedFilters(kept, home);
  assert.deepEqual(withChange(kept, shown, { ...shown, maxPlayTime: 60 }), {
    ...twoPlayerPage,
    search: "Catan",
    maxPlayTime: 60,
  });
  const solo = withChange(kept, shown, { ...shown, playerCount: 1, bestPlayersOnly: false });
  assert.deepEqual([solo.playerCount, solo.bestPlayersOnly], [1, false]);
});

test("the filters that a visitor changed are named, but not the search or the order", () => {
  assert.deepEqual(changedFilters(twoPlayerPage, twoPlayerPage), []);
  const chosen: Filters = {
    ...twoPlayerPage,
    search: "Catan",
    sortBy: "complexity",
    bestPlayersOnly: false,
    ratingRange: [7, 10],
    mechanics: ["Dice Rolling"],
  };
  assert.deepEqual(changedFilters(chosen, twoPlayerPage).sort(), [
    "bestPlayersOnly",
    "mechanics",
    "ratingRange",
  ]);
  assert.deepEqual(changedFilters({ ...chosen, searchAll: true }, twoPlayerPage), []);
});

test("a time limit leaves out games without a known playing time", () => {
  assert.ok(list({ ...home, maxPlayTime: 60 }).every((game) => game.playing_time > 0));
});

test("games like Catan suit its group, share something with it and leave it out", () => {
  const catan = findGame("Catan");
  const found = list({ ...home, likeGameId: catan.id, sortBy: "similarity" });
  assert.ok(found.length > 0 && found.length <= 40);
  assert.ok(!names(found).includes("Catan"));
  const traits = [...catan.categories, ...catan.mechanics];
  for (const game of found) {
    assert.ok(catan.bestwith.some((count) => game.recommendedwith.includes(count)));
    assert.ok([...game.categories, ...game.mechanics].some((trait) => traits.includes(trait)));
  }
});
