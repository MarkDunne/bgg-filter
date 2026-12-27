import { Filters } from "@/types/game";
import { ALL_GAMES, slugify } from "./games";

export interface LandingPageConfig {
  path: string;
  slug: string;
  group: "players" | "complexity" | "category" | "mechanic";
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

function buildFacetPages(
  field: "categories" | "mechanics",
  group: "category" | "mechanic",
  topN: number
): LandingPageConfig[] {
  const counts = new Map<string, number>();
  for (const game of ALL_GAMES) {
    for (const item of game[field]) {
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count >= 15)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([name, count]) => {
      const slug = slugify(name);
      const kind = group === "category" ? "category" : "mechanic";
      return {
        path: `/${group}/${slug}`,
        slug,
        group,
        label: name,
        title: `Best ${name} Board Games by Complexity`,
        h1: `Best ${name} Board Games`,
        description: `Compare the top ${count} ${name} board games by BoardGameGeek rating and complexity. Find the best ${name.toLowerCase()} game for your group's weight preference.`,
        intro: `Explore ${count} top-ranked board games featuring the ${name} ${kind}, plotted by BoardGameGeek rating vs. complexity so you can spot the standout titles at any rules weight.`,
        initialFilters:
          group === "category"
            ? { categories: [name], paretoFilter: "all" }
            : { mechanics: [name], paretoFilter: "all" },
      };
    });
}

export const CATEGORY_PAGES: LandingPageConfig[] = buildFacetPages("categories", "category", 20);
export const MECHANIC_PAGES: LandingPageConfig[] = buildFacetPages("mechanics", "mechanic", 20);

export const ALL_LANDING_PAGES: LandingPageConfig[] = [
  ...PLAYER_PAGES,
  ...COMPLEXITY_PAGES,
  ...CATEGORY_PAGES,
  ...MECHANIC_PAGES,
];

export function findLandingPage(
  group: LandingPageConfig["group"],
  slug: string
): LandingPageConfig | undefined {
  return ALL_LANDING_PAGES.find((p) => p.group === group && p.slug === slug);
}
