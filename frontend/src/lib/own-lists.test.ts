import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answersFromAddress, answersToAddress, findGames, readingMinutes, type FinderGame } from "./evening-finder.ts";
import { buildOwnList, FEWEST_GAMES, MOST_GAMES, OWN_LIST_PAGES, ownListPath } from "./own-lists.ts";

// The real data, so a corrected fact that empties a page or makes one of its sentences wrong fails here
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const GAMES: FinderGame[] = JSON.parse(read("../data/finder-games.json"));
const pages = OWN_LIST_PAGES.map((page) => {
  const list = buildOwnList(page, GAMES);
  return { page, list, matches: list.groups.flatMap(({ matches }) => matches) };
});
const listOf = (slug: string) => pages.find(({ page }) => page.slug === slug)!;

test("every page has enough games but not too many, in groups that aren't empty", () => {
  for (const { page, list, matches } of pages) {
    assert.ok(matches.length >= FEWEST_GAMES && matches.length <= MOST_GAMES, `${page.slug} has ${matches.length} games`);
    for (const { heading, matches } of list.groups) {
      assert.ok(matches.length >= 2, `${page.slug}: "${heading}" has ${matches.length}`);
    }
  }
});

test("no page lists a game twice, or one that doesn't suit the question", () => {
  for (const { page, matches } of pages) {
    const names = matches.map(({ game }) => game.name);
    assert.equal(new Set(names).size, names.length, page.slug);
    for (const { game, misses, unknowns } of matches) {
      assert.deepEqual([...misses, ...unknowns], [], `${page.slug}: ${game.name}`);
    }
  }
});

test("each page opens with three of its own games, and none with a warning", () => {
  for (const { page, list, matches } of pages) {
    assert.equal(list.start.length, 3, page.slug);
    for (const match of list.start) {
      assert.ok(matches.includes(match), `${page.slug}: ${match?.game.name} isn't on the page`);
      assert.ok(!match.tableNote?.isWarning, `${page.slug}: ${match.game.name}`);
    }
  }
});

test("no two pages are nearly the same list", () => {
  for (const a of pages) {
    for (const b of pages) {
      if (a === b) continue;
      const names = new Set(b.matches.map(({ game }) => game.name));
      const shared = a.matches.filter(({ game }) => names.has(game.name)).length;
      assert.ok(shared / a.matches.length <= 0.6, `${a.page.slug} shares ${shared} with ${b.page.slug}`);
    }
  }
});

test("titles, descriptions, addresses and links are right", () => {
  const slugs = OWN_LIST_PAGES.map(({ slug }) => slug);
  for (const field of ["slug", "title", "h1", "description", "label"] as const) {
    assert.equal(new Set(OWN_LIST_PAGES.map((page) => page[field])).size, slugs.length, field);
  }
  for (const page of OWN_LIST_PAGES) {
    assert.match(ownListPath(page), /^\/board-games\/[a-z0-9-]+$/);
    assert.ok(page.title.length <= 60, `${page.slug}: a title of ${page.title.length}`);
    assert.ok(page.description.length <= 170, `${page.slug}: a description of ${page.description.length}`);
    assert.ok(page.related.length > 0);
    for (const slug of page.related) assert.ok(slugs.includes(slug) && slug !== page.slug, slug);
    // The finder has to understand the answers in the link
    assert.deepEqual(answersFromAddress(answersToAddress(page.answers)), page.answers, page.slug);
  }
  const linked = new Set(OWN_LIST_PAGES.flatMap(({ related }) => related));
  assert.deepEqual(slugs.filter((slug) => !linked.has(slug)), [], "pages that no other page links to");
});

/** Games whose name is also an ordinary word. At the start of a sentence, its capital says nothing. */
const ORDINARY_WORDS = ["Go"];

/** Whether a text names a game: as words of their own, so that "Good" isn't Go. */
function namesGame(text: string, name: string): boolean {
  const start = ORDINARY_WORDS.includes(name) ? "(?<=[\\p{L}\\p{N},;:] [“‘]?)" : "(?<![\\p{L}\\p{N}])";
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${start}${literal}(?![\\p{L}\\p{N}])`, "u").test(text);
}

test("a text that names a game is found out", () => {
  for (const [text, name] of [
    ["Start with Azul.", "Azul"], ["Azul’s tiles", "Azul"], ["Try boop. tonight", "boop."], ["We like Go.", "Go"], ["Chess, Go or Hive", "Go"],
  ]) {
    assert.ok(namesGame(text, name), text);
  }
  for (const [text, name] of [["Good games", "Go"], ["Go by your youngest", "Go"], ["It ends. Go on", "Go"], ["Rooted", "Root"]]) {
    assert.ok(!namesGame(text, name), text);
  }
});

test("the texts name no game, and nothing comes from BoardGameGeek", () => {
  for (const { page, list } of pages) {
    const texts = [
      page.title, page.h1, page.description, page.lead, page.finderLinkText,
      page.intro({ suitable: list.suitable, all: GAMES.length }),
      ...page.groups.flatMap(({ heading, text = "" }) => [heading, text]),
      ...page.advice.flatMap(({ heading, text }) => [heading, text]),
    ].join("\n");
    for (const { name } of GAMES) assert.ok(!namesGame(texts, name), `${page.slug} names ${name}`);
    assert.doesNotMatch(texts, /boardgamegeek|\bbgg\b/i);
  }
  // Whatever these files show can come only from here. Everything else has to be looked at first
  const allowed = new RegExp(
    `^(next(/.*)?|react|lucide-react|${[
      "@/data/finder-games.json",
      "@/components/(finder-link|own-list|plain-footer|plain-header|question-page-tracking)",
      "@/lib/(analytics|evening-finder|og-image|own-lists|site|slugify|utils)",
      "\\./(about-link|evening-finder\\.ts|figure-grid|game-page-link|name-line)",
    ].join("|")})$`
  );
  const files = [
    "./own-lists.ts",
    "../components/own-list.tsx",
    "../components/plain-header.tsx",
    "../components/plain-footer.tsx",
    "../components/about-link.tsx",
    "../components/game-page-link.tsx",
    "../components/name-line.ts",
    "../components/figure-grid.ts",
    "../components/finder-link.tsx",
    "../app/board-games/[slug]/page.tsx",
    "../app/board-games/[slug]/opengraph-image.tsx",
  ];
  for (const file of files) {
    for (const [, source] of read(file).matchAll(/(?:from|import\() ?"([^"]+)"/g)) {
      assert.match(source, allowed, `${file} imports ${source}`);
    }
  }
});

/** Suits this many too, without a warning. */
function assertEasyWith(players: number, game: FinderGame) {
  const [found] = findGames([game], { players: String(players) }).picks;
  assert.ok(found, `${game.name} can't be played with ${players}`);
  assert.deepEqual([...found.misses, ...found.unknowns], [], `${game.name} with ${players}`);
  assert.ok(!found.tableNote?.isWarning, `${game.name} with ${players}`);
}

test("what the texts say about the lists is true", () => {
  const six = listOf("for-6-year-olds-and-adults");
  for (const { matches } of six.list.groups.slice(0, 2)) {
    for (const { game } of matches) {
      assert.ok(game.age! <= 6 && game.maxMinutes !== null && game.maxMinutes <= 30, `${game.name} is too long or too hard for the text`);
      // Where a better player simply wins, a child has no fair chance
      assert.ok(game.tags.includes("children") || ["party", "together"].includes(game.evenings[0]), game.name);
    }
  }
  for (const { game } of listOf("co-op-for-5-or-6-players").list.start) {
    for (const players of [5, 6]) assertEasyWith(players, game);
  }
  for (const { game } of listOf("for-8-players").list.groups[2].matches) {
    for (const players of [9, 10]) assertEasyWith(players, game);
  }
  // A game can be on this page for five alone, and then it mustn't stand among those for six
  const [upToSix, , crowded] = listOf("co-op-for-5-or-6-players").list.groups;
  for (const { game } of [...upToSix.matches, ...crowded.matches]) {
    const { picks } = findGames([game], { players: "6" });
    assert.deepEqual([...picks[0].misses, ...picks[0].unknowns], [], `${game.name} with six`);
    assert.equal(picks[0].tableNote?.isWarning ?? false, crowded.matches.some((m) => m.game === game), game.name);
  }
  for (const { game } of [...listOf("co-op-for-families").matches, ...listOf("co-op-for-5-or-6-players").matches]) {
    assert.ok(game.evenings[0] === "together" && !game.tags.includes("hidden roles"), game.name);
  }
  const [youngest, eight, ten] = listOf("co-op-for-families").list.start.map(({ game }) => game.age!);
  assert.ok(youngest <= 6 && eight === 8 && ten === 10, "the three for families go by age");
  for (const { game } of listOf("for-6-players-under-an-hour").matches) {
    assert.ok((game.minutesEach !== null ? game.minutesEach * 6 : game.maxMinutes ?? Infinity) <= 60, game.name);
  }
  for (const { game } of listOf("for-10-or-more-people").matches) {
    assert.ok(game.maxPlayers >= 10 || game.orMore, game.name);
  }
  for (const { game } of listOf("for-10-or-more-people").list.start) {
    assert.ok(game.maxPlayers > 10, `${game.name} stops at ${game.maxPlayers}, and the title says "or more"`);
  }
  // The full table, to which the page leads, has other short ones. If all are on the page, say so there
  const isShort = ({ words }: { words: number }) => readingMinutes(words) <= 5;
  const table: { name: string; words: number }[] = JSON.parse(read("../data/rulebooks.json"));
  const onPage = listOf("rules-in-5-minutes").matches.map(({ game }) => game.name);
  assert.ok(table.some((book) => isShort(book) && !onPage.includes(book.name)));
  for (const { game } of listOf("for-8-year-olds-and-adults").matches) {
    assert.ok(game.age === 7 || game.age === 8, game.name);
  }
  for (const { game } of listOf("deep-games-under-2-hours").matches) {
    const column = listOf("deep-games-under-2-hours").page.column!.text(game);
    assert.match(column, /^\d+(–\d+|(, \d+)+)?$/, `${game.name}: "${column}"`);
  }
});
