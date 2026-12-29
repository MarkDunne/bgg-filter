import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Filters, Game } from "@/types/game";
import { createDefaultFilters, filterGames } from "./filter-games.ts";
import { gamesLike } from "./game-lists.ts";
import { NEEDS_ANOTHER_BOX, WRONG_EXAMPLES, pickForPage, pickGames, pickMatches } from "./openings.ts";
import { keepCountsOnBox } from "./player-counts.ts";
import { VOTE_LIST_PAGES, buildVoteList } from "./vote-lists.ts";

// The real data, so run these after a data update too
const rawGames: Game[] = JSON.parse(
  readFileSync(new URL("../data/games.json", import.meta.url), "utf8")
);
const games = rawGames.map((game) => ({
  ...game,
  bestwith: keepCountsOnBox(game.bestwith, game),
  recommendedwith: keepCountsOnBox(game.recommendedwith, game),
}));

/** Every label with enough games for a page, which includes all that have one. */
const labelsOf = (field: "categories" | "mechanics") => {
  const all = games.flatMap((game) => game[field]);
  return [...new Set(all)].filter((name) => all.filter((other) => other === name).length >= 15);
};
const PAGES: Partial<Filters>[] = [
  ...[1, 2, 3, 4, 5, 6].map((playerCount) => ({ playerCount, bestPlayersOnly: true })),
  ...([[1, 2], [2, 2.75], [2.75, 3.5], [3.5, 5]] as [number, number][]).map((complexityRange) => ({
    complexityRange,
  })),
  ...labelsOf("categories").map((name) => ({ categories: [name] })),
  ...labelsOf("mechanics").map((name) => ({ mechanics: [name] })),
  { playerCount: 2, bestPlayersOnly: true, mechanics: ["Worker Placement"] },
  { playerCount: 2, bestPlayersOnly: true, mechanics: ["Cooperative Game"] },
  { playerCount: 1, complexityRange: [1, 2] },
];
const listedOn = (filters: Partial<Filters>, from = games) =>
  filterGames(from, { ...createDefaultFilters([0, 10]), paretoFilter: "all", ...filters });

/** What each phrase claims about a game among those that its page lists. */
const CLAIMS: [RegExp, (game: Game, listed: Game[]) => boolean][] = [
  [/^is the best rated/, (game, all) => all.every((g) => g.bayesaverage <= game.bayesaverage)],
  [/^is among the five best rated here/, (game, all) => all.filter((g) => g.bayesaverage > game.bayesaverage).length < 5],
  [/can take (\d+) hours$/, (game) => game.playing_time >= 180 && game.playing_time % 60 === 0],
  [/can take over (\d+) hours$/, (game) => game.playing_time > 180],
  [/^is easy to learn/, (game) => game.complexity < 2],
  [/^is fairly easy/, (game) => game.complexity >= 1.995 && game.complexity < 2.75],
  [
    /^is easier than most/,
    (game, all) => all.filter((g) => g.complexity > game.complexity).length > all.length / 2,
  ],
  [/20 minutes or less/, (game) => game.playing_time > 0 && game.playing_time <= 20],
  [/half an hour or less/, (game) => game.playing_time > 0 && game.playing_time <= 30],
  [/fits in an hour$/, (game) => game.playing_time > 0 && game.playing_time <= 60],
  [/fits in an hour and a half/, (game) => game.playing_time > 60 && game.playing_time <= 90],
  [/fits in two hours/, (game) => game.playing_time > 90 && game.playing_time <= 120],
  [/^is highly rated|^is worth a look too$/, () => true],
];

/** What a page for groups adds, by the numbers of players that a game with more seats is recommended for. */
const FEW_PLAYERS: Record<string, string | undefined> = {
  "1": "best with one player",
  "2": "best with two players",
  "1,2": "best with one or two players",
};

function checkClaims(filters: Partial<Filters>, from = games) {
  const listed = listedOn(filters, from);
  const picks = pickForPage(from, filters);
  const page = JSON.stringify(filters);
  assert.equal(new Set(picks.map((pick) => pick.name)).size, picks.length, page);
  const isForGroups =
    (filters.playerCount ?? 3) > 2 && filters.mechanics?.[0] !== "Solo / Solitaire Game";
  for (const { name, note, says } of picks) {
    const claims = CLAIMS.filter(([words]) => words.test(says));
    assert.ok(claims.length > 0, `${page}: nothing checks "${says}"`);
    const named = listed.filter((game) => game.name === name);
    const game = named.find((g) => claims.every(([, holds]) => holds(g, listed)));
    assert.ok(game, `${page}: ${name} ${says}`);
    assert.ok(!NEEDS_ANOTHER_BOX.has(game.id), `${page}: ${name} needs another box`);
    const most = game.max_players;
    const isForFew = isForGroups && most <= 2;
    assert.equal(note === "two players only", isForFew && most === 2, `${page}: ${name}`);
    assert.equal(note === "one player only", isForFew && most === 1, `${page}: ${name}`);
    const few = isForGroups && most > 2 ? FEW_PLAYERS[String(game.recommendedwith)] : undefined;
    assert.equal(note?.startsWith("best with") ? note : undefined, few, `${page}: ${name}`);
  }
  return { picks, listed };
}

test("every page names three of its games, and what it says of them is true", () => {
  assert.ok(PAGES.length > 70);
  for (const filters of PAGES) {
    assert.equal(checkClaims(filters).picks.length, 3, JSON.stringify(filters));
  }
});

test("what the lists for two and four players say of three games is true, and says more than the list", () => {
  for (const page of VOTE_LIST_PAGES) {
    const { list, picks } = buildVoteList(page, games);
    const listed = list.sections.flatMap(({ groups }) => groups.flatMap((g) => g.games.map(({ game }) => game)));
    for (const { name, says } of picks) {
      const claims = CLAIMS.filter(([words]) => words.test(says));
      assert.ok(claims.length > 0, `${page.slug}: nothing checks "${says}"`);
      const game = listed.find((other) => other.name === name)!;
      assert.ok(claims.every(([, holds]) => holds(game, listed)), `${page.slug}: ${name} ${says}`);
      assert.ok(!NEEDS_ANOTHER_BOX.has(game.id), `${page.slug}: ${name} needs another box`);
      for (const [words, holds] of claims.filter(([words]) => /take|fits/.test(words.source))) {
        assert.ok(!listed.every((other) => holds(other, listed)), `${page.slug}: all ${words}`);
      }
    }
  }
});

test("what the page for medium games says about their time is true", () => {
  const listed = listedOn({ complexityRange: [2.75, 3.5] });
  // "Most take over an hour, and some take three or more"
  assert.ok(listed.filter((game) => game.playing_time > 60).length > 0.6 * listed.length);
  assert.ok(listed.filter((game) => game.playing_time >= 180).length >= 5);
});

test("it stays true when the data changes, with fewer names on a page that has few games", () => {
  let short = 0;
  for (let start = 0; start < 25; start++) {
    const few = games.filter((_, index) => index % 25 === start);
    for (const filters of PAGES) {
      const { picks, listed } = checkClaims(filters, few);
      assert.ok(picks.length <= Math.min(3, listed.length));
      if (picks.length < 3) short++;
    }
  }
  assert.ok(short > 0);
  assert.deepEqual(pickGames([]), []);
});

test("a game that isn't an example of the page's label is never named, whatever its rating", () => {
  for (const [label, wrong] of Object.entries(WRONG_EXAMPLES)) {
    const field = games.some((game) => game.categories.includes(label)) ? "categories" : "mechanics";
    const named = pickForPage(games, { [field]: [label] }).map((pick) => pick.name);
    for (const [id, name] of wrong) {
      const game = games.find((other) => other.id === id);
      if (!game) continue; // It has left the top games
      assert.ok(game.name.startsWith(name), `${id} is ${game.name}, not ${name}`);
      assert.ok(!named.includes(game.name), `${label}: ${name}`);
    }
  }
});

test("what we know about a game's box goes with the right game", () => {
  for (const [id, name] of NEEDS_ANOTHER_BOX) {
    const game = games.find((other) => other.id === id);
    if (game) assert.ok(game.name.startsWith(name), `${id} is ${game.name}, not ${name}`);
  }
});

const made = (name: string, bayesaverage: number, more: Partial<Game> = {}) =>
  ({
    id: name.length * 1000 + bayesaverage * 10,
    name,
    bayesaverage,
    complexity: 3,
    playing_time: 120,
    max_players: 4,
    recommendedwith: [2, 3, 4],
    categories: [],
    mechanics: [],
    ...more,
  }) as unknown as Game;
const fillers = Array.from({ length: 8 }, (_, i) => made(`Filler ${"abcdefgh"[i]}`, 6 + i / 100));

test("a game that wins two rules is named once, and the next one takes the second place", () => {
  const picks = pickGames([
    made("Winner", 8.5, { complexity: 1.5, playing_time: 30 }),
    made("Easy and quick", 8, { complexity: 1.6, playing_time: 30 }),
    made("Quick", 7.5, { playing_time: 45 }),
    ...fillers,
  ]);
  assert.deepEqual(picks, [
    { name: "Winner", says: "is the best rated" },
    { name: "Easy and quick", says: "is easy to learn" },
    { name: "Quick", says: "fits in an hour" },
  ]);
});

test("boxes of one family aren't named together", () => {
  const names = pickGames([
    made("Pandemic Legacy: Season 1", 8.5),
    made("Pandemic", 8, { complexity: 1.5 }),
    made("Iberia", 7.9, { complexity: 1.5 }), // Pandemic: Iberia
    made("Azul", 7.5, { complexity: 1.7 }),
    made("Azul: Summer Pavilion", 7.4, { playing_time: 45 }),
    made("Quick", 7.2, { playing_time: 45 }),
    ...fillers,
  ]).map((pick) => pick.name);
  assert.deepEqual(names, ["Pandemic Legacy: Season 1", "Azul", "Quick"]);
});

test("a game for two is named to groups only as the best rated, or for want of others", () => {
  const two = { max_players: 2 };
  const picks = (forFewPlayers: boolean) =>
    pickGames(
      [
        made("Best duel", 8.5, two),
        made("Easy duel", 8, { ...two, complexity: 1.5 }),
        made("Quick solo", 7.9, { max_players: 1, playing_time: 45 }),
        made("Easy", 7.5, { complexity: 1.6 }),
        made("Quick", 7.4, { playing_time: 45 }),
        ...fillers,
      ],
      undefined,
      forFewPlayers
    );
  assert.deepEqual(picks(false), [
    { name: "Best duel", note: "two players only", says: "is the best rated" },
    { name: "Easy", says: "is easy to learn" },
    { name: "Quick", says: "fits in an hour" },
  ]);
  assert.deepEqual(picks(true), [
    { name: "Best duel", says: "is the best rated" },
    { name: "Easy duel", says: "is easy to learn" },
    { name: "Quick solo", says: "fits in an hour" },
  ]);
  assert.deepEqual(pickGames([made("Group", 8), made("Alone", 6, { max_players: 1 })]), [
    { name: "Group", says: "is the best rated" },
    { name: "Alone", note: "one player only", says: "is worth a look too" },
  ]);
});

test("a game that seats a group but is recommended only to one or two says so", () => {
  const note = (recommendedwith: number[], forFewPlayers = false) =>
    pickGames([made("Best", 8, { recommendedwith })], undefined, forFewPlayers)[0].note;
  assert.equal(note([1]), "best with one player");
  assert.equal(note([1, 2]), "best with one or two players");
  assert.equal(note([2]), "best with two players");
  assert.equal(note([1, 2, 3]), undefined);
  assert.equal(note([]), undefined); // Nobody has voted
  assert.equal(note([1, 2], true), undefined);
});

test("a box that needs another one isn't named, even as the best rated", () => {
  const [[id, name]] = NEEDS_ANOTHER_BOX;
  const box = made(name, 9, { id, complexity: 1.5, playing_time: 30 });
  assert.deepEqual(pickGames([box]), []);
  assert.deepEqual(pickGames([box, made("Whole", 8)]), [{ name: "Whole", says: "is among the five best rated here" }]);
});

test("a very long game comes last, with its time", () => {
  const others = [made("Easy", 7.5, { complexity: 1.5 }), made("Quick", 7.4, { playing_time: 45 })];
  const long = (playing_time: number) => pickGames([made("Long", 8, { playing_time }), ...others, ...fillers]);
  assert.deepEqual(long(480).map((pick) => pick.name), ["Easy", "Quick", "Long"]);
  assert.equal(long(480)[2].says, "is the best rated, but can take 8 hours");
  assert.equal(long(200)[2].says, "is the best rated, but can take over 3 hours");
  assert.equal(long(150)[0].name, "Long");
});

test("a legacy game or a heavy campaign isn't called quick, nor a poor game easy", () => {
  const campaign = ["Scenario / Mission / Campaign Game"];
  const picks = pickGames([
    made("Best", 8.5),
    made("Legacy", 8, { playing_time: 60, mechanics: ["Legacy Game"] }),
    made("Campaign", 7.9, { playing_time: 60, mechanics: campaign, complexity: 4 }),
    made("Short mission", 7.8, { playing_time: 20, mechanics: campaign }),
    made("Poor", 6.5, { complexity: 1.2 }),
    made("Good", 7.1, { complexity: 2.5 }),
    ...fillers,
  ]);
  assert.deepEqual(picks.slice(1), [
    { name: "Good", says: "is fairly easy to learn" },
    { name: "Short mission", says: "fits in an hour" },
  ]);
});

test("on a label's page, a game with a dozen other labels gives way to one of the top five", () => {
  const label = { field: "mechanics", name: "Tile Placement" } as const;
  const many = { mechanics: Array.from({ length: 15 }, (_, i) => `Label ${i}`) };
  const busy = (count: number) =>
    Array.from({ length: count }, (_, i) => made(`${"ABCDEF"[i]} busy`, 8.5 - i / 100, many));
  const [first] = pickGames([...busy(4), made("Tiles", 8), ...fillers], label);
  assert.deepEqual(first, { name: "Tiles", says: "is among the five best rated here" });
  const [tooFarDown] = pickGames([...busy(6), made("Tiles", 8), ...fillers], label);
  assert.deepEqual(tooFarDown, { name: "A busy", says: "is the best rated" });
});

test("games like Ark Nova: the closest, an easier one and a quick one", () => {
  const arkNova = games.find((game) => game.name === "Ark Nova")!;
  const list = gamesLike(games, arkNova);
  const picks = pickMatches(list);
  const find = (index: number) => games.find((game) => game.name === picks[index].name)!;
  assert.equal(picks.length, 3);
  assert.equal(picks[0].name, list.sections[0].groups[0].games[0].game.name);
  assert.ok(find(1).complexity < arkNova.complexity - 0.4);
  assert.ok(find(2).playing_time > 0 && find(2).playing_time <= 60);
});
