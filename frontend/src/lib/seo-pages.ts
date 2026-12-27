import { Filters } from "@/types/game";
import { ALL_GAMES, slugify } from "./games";
import { QUESTION_PAGES } from "./question-pages";

export interface LandingPageConfig {
  path: string;
  slug: string;
  group: "players" | "complexity" | "category" | "mechanic" | "best" | "games-like";
  label: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
  initialFilters: Partial<Filters>;
}

export const PLAYER_PAGES: LandingPageConfig[] = [
  {
    path: "/players/solo",
    slug: "solo",
    group: "players",
    label: "Solo (1 Player)",
    title: "Best Solo Board Games, by Player Vote",
    h1: "Best Solo Board Games",
    description:
      "Board games that BoardGameGeek voters call best for one player. Compare them by complexity, play time and rating, or add others that also play well solo.",
    intro:
      "We start with the games voted best for solo play on BoardGameGeek, ranked by our Goldilocks Score so you can pick the exact rules weight you want for a solo session.",
    initialFilters: { playerCount: 1, bestPlayersOnly: true, paretoFilter: "all" },
  },
  ...[2, 3, 4, 5, 6].map((n) => ({
    path: `/players/${n}-players`,
    slug: `${n}-players`,
    group: "players" as const,
    label: `${n} Players`,
    title: `Best ${n}-Player Board Games, by Player Vote`,
    h1: `Best ${n}-Player Board Games`,
    description: `Board games that BoardGameGeek voters call best with ${n} players. Compare them by complexity, play time and rating, or add others that also play well with ${n}.`,
    intro: `We start with the games voted best with ${n} players on BoardGameGeek. Use the scatter plot and filters below to dial in your group's preferred complexity, theme, and play time.`,
    initialFilters: { playerCount: n, bestPlayersOnly: true, paretoFilter: "all" as const },
  })),
];

export const COMPLEXITY_PAGES: LandingPageConfig[] = [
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
      "Light board games (complexity 1.0 to 2.0) are quick to teach and welcoming for mixed groups or weeknight play. Games with a Goldilocks Score of 1 deliver the highest BGG ratings at this approachable weight.",
    initialFilters: { complexityRange: [1.0, 2.0], paretoFilter: "all" },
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
      "Medium-light games (complexity 2.0 to 2.75) hit the sweet spot for many game nights: rewarding tactical depth that you can still explain in 10 minutes.",
    initialFilters: { complexityRange: [2.0, 2.75], paretoFilter: "all" },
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
      "Medium-weight games (complexity 2.75 to 3.5) offer rich strategic arcs, engine building, and high replayability without crossing into marathon territory.",
    initialFilters: { complexityRange: [2.75, 3.5], paretoFilter: "all" },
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
    initialFilters: { complexityRange: [3.5, 5.0], paretoFilter: "all" },
  },
];

/**
 * How titles and descriptions name a category or mechanic, where adding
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
  "Area Majority / Influence": "Area Control & Majority Board Games",
  Contracts: "Board Games with Contracts",
  "Cooperative Game": "Cooperative Board Games",
  "Deck, Bag, and Pool Building": "Deck-Building & Bag-Building Board Games",
  "End Game Bonuses": "Board Games with End-Game Bonuses",
  Income: "Board Games with Income",
  "Modular Board": "Board Games with a Modular Board",
  "Scenario / Mission / Campaign Game": "Campaign & Scenario Board Games",
  "Solo / Solitaire Game": "Board Games with a Solo Mode",
  "Variable Player Powers": "Board Games with Variable Player Powers",
  "Variable Set-up": "Board Games with Variable Setup",
};

function buildFacetPages(
  field: "categories" | "mechanics",
  group: "category" | "mechanic",
  publishedNames: string[]
): LandingPageConfig[] {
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
      const kind = group === "category" ? "category" : "mechanic";
      return {
        path: `/${group}/${slug}`,
        slug,
        group,
        label: name,
        title: `Best ${searchName}, by Complexity`,
        h1: `Best ${name} Board Games`,
        description: `Compare the top ${count} ${searchName.toLowerCase()} by BoardGameGeek rating and complexity, and find the best fit for your group.`,
        intro: `Explore ${count} top-ranked board games featuring the ${name} ${kind}, plotted by BoardGameGeek rating vs. complexity so you can spot the standout titles at any rules weight.`,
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
);
export const MECHANIC_PAGES: LandingPageConfig[] = buildFacetPages(
  "mechanics",
  "mechanic",
  PUBLISHED_MECHANICS
);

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
