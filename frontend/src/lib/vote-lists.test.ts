import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Game } from "@/types/game";
import { isCooperative } from "./cooperative.ts";
import { SHORT_FINDERS, type FinderGame } from "./evening-finder.ts";
import { createDefaultFilters, filterGames, needsEveryName } from "./filter-games.ts";
import {
  animalGames,
  bestAtEveryLevel,
  bestSolo,
  bestWithByComplexity,
  bestWithSix,
  coopForTwo,
  cooperativeGames,
  soloForBeginners,
  tilePlacementGames,
  workerPlacementForTwo,
  type GameList,
} from "./game-lists.ts";
import { OWN_LIST_PAGES, buildOwnList } from "./own-lists.ts";
import { keepCountsOnBox } from "./player-counts.ts";
import { slugify } from "./slugify.ts";
import {
  NOT_ABOUT_AREA_CONTROL,
  NOT_ABOUT_DECK_BUILDING,
  VOTE_LIST_PAGES,
  buildVoteList,
  findVoteListPage,
  voteListPath,
  type VoteListPage,
} from "./vote-lists.ts";

// The real data, so run these after a data update too
const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8"));
const games = (read("games.json") as Game[]).map((game) => ({
  ...game,
  bestwith: keepCountsOnBox(game.bestwith, game),
  recommendedwith: keepCountsOnBox(game.recommendedwith, game),
}));

const groupsOf = (list: GameList) => list.sections.flatMap((section) => section.groups);
const shown = (list: GameList) => groupsOf(list).flatMap((g) => g.games.map(({ game }) => game));
const LISTS = VOTE_LIST_PAGES.map((page) => ({ page, ...buildVoteList(page, games) }));

const belongs = ({ keep, leftOut }: VoteListPage, game: Game) => keep(game) && !leftOut?.has(game.id);

/** What a new page has to have: the site's own rule. */
const FEWEST_GAMES = 8;
const MOST_SHARED_OF_TEN = 5;

test("every page has enough games, each once, and all of them suit its number of players", () => {
  for (const { page, list } of LISTS) {
    const found = shown(list);
    assert.ok(found.length >= FEWEST_GAMES, `${page.slug} has ${found.length}`);
    assert.equal(new Set(found).size, found.length, page.slug);
    for (const game of found) {
      const votes = page.addsRecommended ? [...game.bestwith, ...game.recommendedwith] : game.bestwith;
      assert.ok(belongs(page, game) && votes.includes(page.players), `${page.slug}: ${game.name}`);
    }
  }
});

test("at most five of a page's first ten games are among the first ten of another page", () => {
  const plain = (name: string) => name.toLowerCase().replace(/\s*\([^)]*\)|:? second edition$/g, "");
  const firstTen = (names: string[]) => new Set([...new Set(names)].slice(0, 10).map(plain));
  const ofGames = (list: Game[]) => firstTen(list.map(({ name }) => name));
  const finder = (filters: object) =>
    ofGames(
      filterGames(games, { ...createDefaultFilters([0, 10]), paretoFilter: "all", ...filters }, 7, true)
    );
  const labels = (field: "categories" | "mechanics") => [...new Set(games.flatMap((g) => g[field]))];

  const others: [string, Set<string>][] = [
    ...LISTS.map(({ page, list }): [string, Set<string>] => [page.slug, ofGames(shown(list))]),
    ...[1, 2, 3, 4, 5, 6].map((n): [string, Set<string>] => [
      `${n} players`,
      finder({ playerCount: n, bestPlayersOnly: true }),
    ]),
    ...[[1, 2], [2, 2.75], [2.75, 3.5], [3.5, 5]].map((complexityRange): [string, Set<string>] => [
      `complexity ${complexityRange}`,
      finder({ complexityRange }),
    ]),
    ...labels("categories").map((name): [string, Set<string>] => [name, finder({ categories: [name] })]),
    ...labels("mechanics").map((name): [string, Set<string>] => [name, finder({ mechanics: [name] })]),
    ...Object.entries({
      "worker placement for 2": workerPlacementForTwo(games),
      "co-op for 2": coopForTwo(games),
      "solo for beginners": soloForBeginners(games),
      "tables for solo": bestSolo(games),
      "tables for 3": bestWithByComplexity(games, 3),
      "tables for 5": bestWithByComplexity(games, 5),
      "tables for 6": bestWithSix(games),
      "tables of co-ops": cooperativeGames(games),
      "tables of tile placement": tilePlacementGames(games),
      "tables of animals": animalGames(games),
      home: bestAtEveryLevel(games),
    }).map(([name, list]): [string, Set<string>] => [name, ofGames(shown(list))]),
    ...OWN_LIST_PAGES.map((page): [string, Set<string>] => {
      const { start, groups } = buildOwnList(page, read("finder-games.json") as FinderGame[]);
      const matches = [...start, ...groups.flatMap((group) => group.matches)];
      return [page.slug, firstTen(matches.map(({ game }) => game.name))];
    }),
  ];
  // Labels without a page of their own can come close, and nobody sees those lists
  const hasNoPage = new Set(["Abstract Strategy", "Party Game"]);
  for (const { page, list } of LISTS) {
    const mine = ofGames(shown(list));
    for (const [name, theirs] of others) {
      if (name === page.slug || hasNoPage.has(name)) continue;
      const shared = [...mine].filter((game) => theirs.has(game));
      assert.ok(shared.length <= MOST_SHARED_OF_TEN, `${page.slug} and ${name}: ${shared.join(", ")}`);
    }
  }
});

test("the groups keep what their headings say", () => {
  const within = (slug: string, limits: [number, number][]) => {
    const groups = groupsOf(buildVoteList(findVoteListPage(slug)!, games).list);
    assert.equal(groups.length, limits.length, slug);
    groups.forEach((group, index) => {
      const [from, to] = limits[index];
      for (const { game } of group.games) {
        assert.ok(game.playing_time >= from && game.playing_time <= to, `${slug}: ${game.name}`);
      }
    });
  };
  within("heavy-board-games-for-2-players", [[1, 120], [121, Infinity]]);
  within("medium-weight-board-games-for-2-players", [[1, 60], [61, 90], [91, Infinity]]);
  within("quick-board-games-for-2-players", [[1, 20], [21, 30]]);
  within("area-control-games-for-2-players", [[1, 30], [31, 90], [91, Infinity]]);
  within("heavy-board-games-for-4-players", [[1, 120], [121, 180], [181, Infinity]]);
  within("co-op-board-games-for-4-players", [[1, 30], [31, 60], [61, Infinity]]);
  within("quick-board-games-for-4-players", [[1, 20], [21, 30]]);

  for (const slug of ["long-board-games-for-2-players", "deck-building-games-for-2-players"]) {
    const [against, together] = groupsOf(buildVoteList(findVoteListPage(slug)!, games).list);
    assert.ok(against.games.every(({ game }) => !isCooperative(game)), slug);
    assert.ok(together.games.every(({ game }) => isCooperative(game)), slug);
  }
  const [duels] = groupsOf(
    buildVoteList(findVoteListPage("abstract-strategy-games-for-2-players")!, games).list
  );
  assert.ok(duels.games.every(({ game }) => game.max_players === 2));
  const [best, recommended] = groupsOf(
    buildVoteList(findVoteListPage("party-games-for-4-players")!, games).list
  );
  assert.ok(best.games.every(({ game }) => game.bestwith.includes(4)));
  // The intro says that these are better with more people
  assert.ok(recommended.games.every(({ game }) => game.bestwith.every((count) => count > 4)));
});

test("a game that nobody voted best with any number is in no count, because the page says that there is one", () => {
  const page = findVoteListPage("party-games-for-4-players")!;
  const party = games.find(page.keep)!;
  const count = (bestwith: number[], recommendedwith: number[]) => {
    const { list, votes } = buildVoteList(page, [{ ...party, id: 1, min_players: 2, max_players: 8, bestwith, recommendedwith }]);
    return [list.total, votes.best, votes.recommended, votes.notRecommended];
  };
  assert.deepEqual(count([4], [4, 5]), [1, 1, 0, 0]);
  assert.deepEqual(count([6], [4, 6]), [1, 0, 1, 0]);
  assert.deepEqual(count([3], [3, 4]), [0, 0, 1, 0]); // The second table promises games that are better with more
  assert.deepEqual(count([6], [5, 6]), [0, 0, 0, 1]);
  assert.deepEqual(count([], [4]), [0, 0, 0, 0]);
  assert.deepEqual(count([], [6]), [0, 0, 0, 0]);
});

test("a co-op with opponents is under neither heading", () => {
  const page = findVoteListPage("long-board-games-for-2-players")!;
  const [game] = games.filter(page.keep);
  const total = (mechanics: string[]) =>
    buildVoteList(page, [{ ...game, id: 1, bestwith: [2], mechanics }]).list.total;
  assert.equal(total(["Cooperative Game"]), 1);
  assert.equal(total(["Dice Rolling"]), 1);
  assert.equal(total(["Cooperative Game", "Traitor Game"]), 0);
});

test("the games that a page advises against take its number, and voters don't recommend it", () => {
  for (const { page, list, votes, notRecommended } of LISTS) {
    assert.ok(notRecommended.length <= votes.notRecommended, page.slug);
    for (const game of notRecommended) {
      assert.ok(belongs(page, game), `${page.slug}: ${game.name}`);
      assert.ok(game.bestwith.length > 0, game.name);
      assert.ok(game.min_players <= page.players && game.max_players >= page.players, game.name);
      assert.ok(game.recommendedwith.length > 0, game.name);
      assert.ok(![...game.bestwith, ...game.recommendedwith].includes(page.players), game.name);
      assert.ok(!shown(list).includes(game), game.name);
    }
  }
});

test("the opening names only games that are in the tables and voted best with that number", () => {
  for (const { page, list, picks } of LISTS) {
    assert.equal(picks.length, 3, page.slug);
    for (const { name, says } of picks) {
      const game = shown(list).find((other) => other.name === name);
      assert.ok(game?.bestwith.includes(page.players), `${page.slug}: ${name}`);
      // The party games' second table is not in the choice, and could hold a better rated one
      if (says.startsWith("is the best rated")) {
        const highest = Math.max(...shown(list).map(({ bayesaverage }) => bayesaverage));
        assert.equal(game?.bayesaverage, highest, `${page.slug}: ${name} is not the best rated`);
      }
    }
  }
});

test("games that only have the label are left out", () => {
  const cases = [
    ["deck-building-games-for-2-players", "Deck, Bag, and Pool Building", NOT_ABOUT_DECK_BUILDING],
    ["area-control-games-for-2-players", "Area Majority / Influence", NOT_ABOUT_AREA_CONTROL],
  ] as const;
  for (const [slug, label, leftOut] of cases) {
    const page = findVoteListPage(slug)!;
    for (const [id, name] of leftOut) {
      const game = games.find((other) => other.id === id);
      if (!game) continue; // It has left the top games
      assert.ok(game.name.startsWith(name), `${id} is ${game.name}, not ${name}`);
      assert.ok(game.mechanics.includes(label) && !belongs(page, game), name);
    }
  }
});

test("the link to a mechanic's own page shows the games of the table and more, and a second mechanic narrows it", () => {
  const withPath = VOTE_LIST_PAGES.filter(({ finder }) => finder.path);
  assert.equal(withPath.length, 3);
  for (const page of withPath) {
    const { path, filters } = page.finder;
    const [name, ...others] = filters.mechanics!;
    assert.equal(path, `/mechanic/${slugify(name)}`);
    assert.deepEqual(others, []);
    if (page.about) assert.equal(name, page.about.name);
    const defaults = { ...createDefaultFilters([0, 10]), paretoFilter: "all" as const, mechanics: filters.mechanics! };
    const open = { ...defaults, ...filters };
    const find = (chosen: typeof open) =>
      filterGames(games, chosen, 7, true, undefined, needsEveryName(chosen, defaults));
    const found = find(open);
    const inTable = shown(buildVoteList(page, games).list);
    for (const game of inTable) assert.ok(found.some(({ id }) => id === game.id), `${page.slug}: ${game.name}`);
    assert.ok(found.length > inTable.length, `${page.slug}: "See more games"`);
    const both = find({ ...open, mechanics: [...open.mechanics, "Hand Management"] });
    assert.ok(both.length > 0 && both.length < found.length, page.slug);
  }
});

test("a page that runs out of games keeps no empty group", () => {
  for (const { page } of LISTS) {
    for (let start = 0; start < 25; start++) {
      const { list } = buildVoteList(page, games.filter((_, index) => index % 25 === start));
      assert.ok(groupsOf(list).every((group) => group.games.length > 0), page.slug);
      assert.equal(list.total === 0, list.sections.length === 0, page.slug);
    }
  }
});

test("titles and descriptions fit a search result, and every page is linked from another", () => {
  const all = VOTE_LIST_PAGES;
  for (const key of ["slug", "title", "h1", "description", "label"] as const) {
    assert.equal(new Set(all.map((page) => page[key])).size, all.length, key);
  }
  for (const page of all) {
    assert.ok(page.title.length <= 60, `${page.slug}: title of ${page.title.length}`);
    assert.ok(page.description.length <= 160, `${page.slug}: description of ${page.description.length}`);
    assert.ok(page.related.every((slug) => slug !== page.slug && findVoteListPage(slug)), page.slug);
    assert.ok(all.some((other) => other.related.includes(page.slug)), `${page.slug} has no link`);
  }
});

test("older pages lead to every list, at most two links each, and none of them is in the A/B test", () => {
  const source = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
  const [, categories, mechanics] = source("./seo-pages.ts").split(/const PUBLISHED_\w+ = \[/);
  const paths = (group: string, names: string) =>
    [...names.split("];")[0].matchAll(/"([^"]+)"/g)].map(([, name]) => `/${group}/${slugify(name)}`);
  const withFinder = [...paths("category", categories), ...paths("mechanic", mechanics)];
  const inQuestionPages = [...source("./question-pages.ts").matchAll(/path: "(\/lists\/[^"]+)"/g)].map(
    ([, path]) => path
  );
  const lists = VOTE_LIST_PAGES.map(voteListPath);
  for (const path of inQuestionPages) assert.ok(lists.includes(path), `${path} doesn't exist`);

  const linksOn = new Map<string, number>();
  for (const page of VOTE_LIST_PAGES) {
    const path = voteListPath(page);
    assert.ok(page.linkedFrom.length > 0 || inQuestionPages.includes(path), `nothing leads to ${path}`);
    for (const older of page.linkedFrom) {
      assert.ok(withFinder.includes(older), `${older} doesn't exist`);
      assert.ok(!(older in SHORT_FINDERS), `${older} has to stay as it is while the test runs`);
      linksOn.set(older, (linksOn.get(older) ?? 0) + 1);
    }
  }
  // They stand above the games, and on a phone each takes up a line
  for (const [older, links] of linksOn) assert.ok(links <= 2, `${older} has ${links}`);
});
