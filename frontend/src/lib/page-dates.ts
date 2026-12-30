/**
 * When a page last came to say something else or link elsewhere, for the sitemap. See "Dates in the
 * sitemap" in the README. New data from BoardGameGeek needs no entry, and what stands in the footer
 * of every page doesn't count.
 */
const CHANGED: Record<string, string[]> = {
  "2026-12-30T08:03Z": [
    "/board-games/for-10-or-more-people", "/board-games/rules-in-5-minutes",
    "/lists/area-control-games-for-2-players", "/lists/co-op-board-games-for-4-players",
    "/lists/deck-building-games-for-2-players", "/lists/heavy-board-games-for-2-players",
    "/lists/heavy-board-games-for-4-players", "/lists/long-board-games-for-2-players",
    "/lists/medium-weight-board-games-for-2-players", "/lists/party-games-for-4-players",
    "/lists/quick-board-games-for-2-players", "/lists/quick-board-games-for-4-players",
  ],
  "2026-12-30T00:46Z": [
    "/best/co-op-games-for-2-players", "/best/worker-placement-games-for-2-players",
    "/category/card-game", "/category/deduction", "/category/economic", "/category/wargame",
    "/games-like/ark-nova", "/mechanic/area-majority-influence",
    "/mechanic/deck-bag-and-pool-building", "/mechanic/scenario-mission-campaign-game",
    "/mechanic/tile-placement",
  ],
  "2026-12-29T23:55Z": [
    "/complexity/medium", "/what-board-game-should-i-play", "/who-goes-first-in-board-games",
    "/lists/abstract-strategy-games-for-2-players",
  ],
  "2026-12-29T21:47Z": [
    "/board-games/co-op-for-5-or-6-players", "/board-games/co-op-for-families",
    "/board-games/deep-games-under-2-hours", "/board-games/for-6-players-under-an-hour",
    "/board-games/for-6-year-olds-and-adults", "/board-games/for-7-players",
    "/board-games/for-8-players", "/board-games/for-8-year-olds-and-adults",
    "/board-games/strategy-for-4-players-under-an-hour", "/how-long-are-board-game-rulebooks",
  ],
  "2026-12-28T17:53Z": ["/about"],
};

/** The page's own last change, or that of the data it shows if that is later. */
export function lastChange(path: string, dataUpdatedAt?: string | Date): Date | undefined {
  const own = Object.keys(CHANGED).filter((time) => CHANGED[time].includes(path));
  const times = [...own, dataUpdatedAt ?? []].flat().map((time) => new Date(time).getTime());
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}
