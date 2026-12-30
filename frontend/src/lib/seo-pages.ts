import { Filters } from "@/types/game";
import { ALL_GAMES } from "./games";
import { GUIDED_PAGES } from "./list-guides";
import { pickForPage, type OpeningPick } from "./openings";
import { QUESTION_PAGES, TOP_GAMES, type ListGuide } from "./question-pages";
import { slugify } from "./slugify";

export interface LandingPageConfig {
  path: string;
  slug: string;
  group: "players" | "complexity" | "category" | "mechanic" | "best" | "games-like";
  label: string;
  title: string;
  h1: string;
  description: string;
  /** The games that the opening names, before `intro`. */
  picks: OpeningPick[];
  intro: string;
  initialFilters: Partial<Filters>;
  /** Tables and advice below the finder. */
  guide?: ListGuide;
}

type PageTexts = Omit<LandingPageConfig, "picks">;

/**
 * Adds the games that the opening names, and puts the texts from list-guides.ts in place of the
 * standard ones on the pages that have them.
 */
const complete = (page: PageTexts): LandingPageConfig => ({
  ...page,
  picks: pickForPage(ALL_GAMES, page.initialFilters),
  ...GUIDED_PAGES[page.path],
});

const PLAYER_TEXTS: PageTexts[] = [
  {
    ...GUIDED_PAGES["/players/solo"],
    path: "/players/solo",
    slug: "solo",
    group: "players",
    label: "Solo (1 Player)",
    initialFilters: { playerCount: 1, bestPlayersOnly: true, paretoFilter: "all" },
  },
  ...[2, 3, 4, 5, 6].map((n): PageTexts => ({
    path: `/players/${n}-players`,
    slug: `${n}-players`,
    group: "players",
    label: `${n} Players`,
    title: `Best ${n}-Player Board Games, by Player Vote`,
    h1: `Best ${n}-Player Board Games`,
    description: `Board games that BoardGameGeek voters call best with ${n} players. Compare them by complexity, play time and rating, or add others that also play well with ${n}.`,
    intro: `These are the games in BoardGameGeek’s ${TOP_GAMES} that its users voted best with ${n} players. Narrow them down by time, complexity or theme.`,
    initialFilters: { playerCount: n, bestPlayersOnly: true, paretoFilter: "all" },
  })),
];

export const PLAYER_PAGES: LandingPageConfig[] = PLAYER_TEXTS.map(complete);

const COMPLEXITY_TEXTS: PageTexts[] = [
  {
    path: "/complexity/light",
    slug: "light",
    group: "complexity",
    label: "Light (1.0 – 2.0)",
    title: "Best Light & Easy-to-Learn Board Games",
    h1: "Best Light Board Games",
    description:
      "Explore the highest-rated light board games (BGG complexity 1.0–2.0). Easy to teach, quick to play, and top-rated for their rules weight.",
    intro:
      "Light board games (complexity 1.0 to 2.0) are quick to teach and welcoming for mixed groups or weeknight play.",
    initialFilters: { complexityRange: [1.0, 2.0], paretoFilter: "all", sortBy: "bayesaverage" },
  },
  {
    path: "/complexity/medium-light",
    slug: "medium-light",
    group: "complexity",
    label: "Medium-Light (2.0 – 2.75)",
    title: "Best Medium-Light Gateway Board Games",
    h1: "Best Medium-Light Board Games",
    description:
      "Find the best gateway and medium-light board games (BGG complexity 2.0–2.75). Meaningful decisions without heavy rulebooks.",
    intro:
      "Medium-light games (complexity 2.0 to 2.75) hit the sweet spot for many game nights: rewarding tactical depth without a long rules explanation.",
    initialFilters: { complexityRange: [2.0, 2.75], paretoFilter: "all", sortBy: "bayesaverage" },
  },
  {
    path: "/complexity/medium",
    slug: "medium",
    group: "complexity",
    label: "Medium (2.75 – 3.5)",
    title: "Best Medium-Weight Strategy Board Games",
    h1: "Best Medium Strategy Board Games",
    description:
      "Discover top-rated medium-weight board games (BGG complexity 2.75–3.5). Deep strategy balanced by our Goldilocks Score.",
    intro:
      "Medium-weight games (complexity 2.75 to 3.5) give you plenty to think about, but are easier than heavy ones. Most take over an hour, and some take three or more.",
    initialFilters: { complexityRange: [2.75, 3.5], paretoFilter: "all", sortBy: "bayesaverage" },
  },
  {
    path: "/complexity/heavy",
    slug: "heavy",
    group: "complexity",
    label: "Heavy (3.5 – 5.0)",
    title: "Best Heavy Strategy Board Games",
    h1: "Best Heavy Board Games",
    description:
      "Browse the best-rated heavy board games (BGG complexity 3.5–5.0). Compare top brain-burning strategy titles by rating and weight.",
    intro:
      "Heavy board games (complexity 3.5 to 5.0) reward deep planning and mastery. Compare the highest-rated heavy titles to see which ones truly earn their rules overhead.",
    initialFilters: { complexityRange: [3.5, 5.0], paretoFilter: "all", sortBy: "bayesaverage" },
  },
];

export const COMPLEXITY_PAGES: LandingPageConfig[] = COMPLEXITY_TEXTS.map(complete);

/**
 * How titles, headings and descriptions name a category or mechanic, where adding
 * "Board Games" to BoardGameGeek's own name reads badly or isn't what people
 * search for. Any name not listed here gets "<name> Board Games".
 */
const SEARCH_NAMES: Record<string, string> = {
  // Categories
  Ancient: "Ancient-Themed Board Games",
  Animals: "Animal-Themed Board Games",
  "Card Game": "Card Games",
  Dice: "Dice Games",
  "Industry / Manufacturing": "Industry & Manufacturing Board Games",
  "Novel-based": "Board Games Based on Books",
  "Science Fiction": "Sci-Fi Board Games",
  Wargame: "Wargames",
  // Mechanics
  "Action Points": "Action Point Board Games",
  "Area Majority / Influence": "Area Control & Majority Board Games",
  Contracts: "Board Games with Contracts",
  "Cooperative Game": "Cooperative Board Games",
  "Deck, Bag, and Pool Building": "Deck-Building & Bag-Building Board Games",
  "End Game Bonuses": "Board Games with End-Game Bonuses",
  Income: "Board Games with Income",
  "Modular Board": "Board Games with a Modular Board",
  "Scenario / Mission / Campaign Game": "Campaign & Scenario Board Games",
  "Solo / Solitaire Game": "Board Games with a Solo Mode",
  "Take That": "“Take That” Board Games",
  "Variable Player Powers": "Board Games with Variable Player Powers",
  "Variable Set-up": "Board Games with Variable Setup",
};

/**
 * For breadcrumbs and the links at the foot of the page: the part of a search name that tells it
 * from the others, such as "Solo Mode", "Card Games" or "Fantasy".
 */
const shortName = (searchName: string) =>
  searchName
    .replace(/ Board Games$/, "")
    .replace(/^Board Games (with (an? )?)?/, "")
    .replace(/^Action Point$/, "Action Points");

function buildFacetPages(
  field: "categories" | "mechanics",
  group: "category" | "mechanic",
  publishedNames: string[]
): PageTexts[] {
  const counts = new Map<string, number>();
  for (const game of ALL_GAMES) {
    for (const item of game[field]) {
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
  }

  // Stop the build rather than publish an empty page: the live site then stays as it was.
  const missing = publishedNames.filter((name) => !counts.has(name));
  if (missing.length > 0) {
    throw new Error(
      `No games in these published ${field}: ${missing.join(", ")}. If BoardGameGeek renamed one, ` +
        `map its new name back to the old one in games.ts, so that the page keeps its address.`
    );
  }

  return publishedNames
    .map((name) => [name, counts.get(name) ?? 0] as const)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => {
      const slug = slugify(name);
      const searchName = SEARCH_NAMES[name] ?? `${name} Board Games`;
      return {
        path: `/${group}/${slug}`,
        slug,
        group,
        label: shortName(searchName),
        title: `Best ${searchName}, by Complexity`,
        h1: `Best ${searchName}`,
        description: `Compare the top ${count} ${searchName.toLowerCase()} by BoardGameGeek rating and complexity, and find the best fit for your group.`,
        intro: `Below are all ${count} games in BoardGameGeek’s ${TOP_GAMES} that it labels “${name}”. Compare their ratings and complexity, or narrow them down by players and time.`,
        initialFilters:
          group === "category"
            ? { categories: [name], paretoFilter: "all" }
            : { mechanics: [name], paretoFilter: "all" },
      };
    });
}

/**
 * The categories and mechanics that have a page, by BoardGameGeek's name for them.
 * The address comes from the name, and search engines and ChatGPT link to it, so
 * never remove or rename an entry, even when few games are left. To publish a new
 * page, add its name; about 15 games is enough for a useful one. The order doesn't
 * matter, since pages are sorted by their current number of games.
 */
const PUBLISHED_CATEGORIES = [
  "Card Game",
  "Fantasy",
  "Economic",
  "Fighting",
  "Science Fiction",
  "Adventure",
  "Exploration",
  "Animals",
  "City Building",
  "Medieval",
  "Dice",
  "Wargame",
  "Territory Building",
  "Deduction",
  "Miniatures",
  "Ancient",
  "Novel-based",
  "Industry / Manufacturing",
  "Civilization",
  "Horror",
];

const PUBLISHED_MECHANICS = [
  "Hand Management",
  "Variable Player Powers",
  "Solo / Solitaire Game",
  "Dice Rolling",
  "Open Drafting",
  "Set Collection",
  "Variable Set-up",
  "End Game Bonuses",
  "Area Majority / Influence",
  "Modular Board",
  "Cooperative Game",
  "Tile Placement",
  "Worker Placement",
  "Action Points",
  "Scenario / Mission / Campaign Game",
  "Grid Movement",
  "Income",
  "Deck, Bag, and Pool Building",
  "Contracts",
  "Take That",
];

export const CATEGORY_PAGES: LandingPageConfig[] = buildFacetPages(
  "categories",
  "category",
  PUBLISHED_CATEGORIES
).map(complete);
export const MECHANIC_PAGES: LandingPageConfig[] = buildFacetPages(
  "mechanics",
  "mechanic",
  PUBLISHED_MECHANICS
).map(complete);

export const ALL_LANDING_PAGES: LandingPageConfig[] = [
  ...PLAYER_PAGES,
  ...COMPLEXITY_PAGES,
  ...CATEGORY_PAGES,
  ...MECHANIC_PAGES,
  ...QUESTION_PAGES,
];

export function findLandingPage(
  group: LandingPageConfig["group"],
  slug: string
): LandingPageConfig | undefined {
  return ALL_LANDING_PAGES.find((p) => p.group === group && p.slug === slug);
}
