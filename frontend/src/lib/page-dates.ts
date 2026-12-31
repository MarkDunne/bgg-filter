/**
 * When a page last came to say something else or link elsewhere, for the sitemap. See "Dates in the
 * sitemap" in the README. New data from BoardGameGeek needs no entry, and what stands in the footer
 * of every page doesn't count.
 */
const CHANGED: Record<string, string[]> = {
  "2026-12-31T09:32Z": ["/"],
  "2026-12-31T04:07Z": ["/players/5-players"],
  "2026-12-30T23:19Z": ["/who-goes-first-in-board-games"],
  "2026-12-30T22:52Z": ["/how-long-are-board-game-rulebooks"],
  "2026-12-30T22:31Z": [
    "/board-games/co-op-for-5-or-6-players", "/board-games/co-op-for-families", "/players/2-players",
  ],
  "2026-12-30T21:32Z": ["/players/3-players", "/players/4-players"],
  "2026-12-30T20:28Z": ["/about"],
  "2026-12-30T09:56Z": [
    "/best/solo-board-games-for-beginners", "/what-board-game-should-i-play",
  ],
  "2026-12-30T08:57Z": [
    "/", "/best/co-op-games-for-2-players",
    "/best/worker-placement-games-for-2-players", "/board-games/deep-games-under-2-hours",
    "/category/adventure", "/category/ancient", "/category/animals", "/category/card-game",
    "/category/city-building", "/category/civilization", "/category/deduction", "/category/dice",
    "/category/economic", "/category/exploration", "/category/fantasy", "/category/fighting",
    "/category/horror", "/category/industry-manufacturing", "/category/medieval",
    "/category/miniatures", "/category/novel-based", "/category/science-fiction",
    "/category/territory-building", "/category/wargame", "/complexity/heavy", "/complexity/light",
    "/complexity/medium", "/complexity/medium-light", "/games-like/ark-nova",
    "/lists/abstract-strategy-games-for-2-players", "/lists/area-control-games-for-2-players",
    "/lists/co-op-board-games-for-4-players", "/lists/deck-building-games-for-2-players",
    "/lists/heavy-board-games-for-2-players", "/lists/heavy-board-games-for-4-players",
    "/lists/long-board-games-for-2-players", "/lists/medium-weight-board-games-for-2-players",
    "/lists/party-games-for-4-players", "/lists/quick-board-games-for-2-players",
    "/lists/quick-board-games-for-4-players", "/mechanic/action-points",
    "/mechanic/area-majority-influence", "/mechanic/contracts", "/mechanic/cooperative-game",
    "/mechanic/deck-bag-and-pool-building", "/mechanic/dice-rolling", "/mechanic/end-game-bonuses",
    "/mechanic/grid-movement", "/mechanic/hand-management", "/mechanic/income",
    "/mechanic/modular-board", "/mechanic/open-drafting",
    "/mechanic/scenario-mission-campaign-game", "/mechanic/set-collection",
    "/mechanic/solo-solitaire-game", "/mechanic/take-that", "/mechanic/tile-placement",
    "/mechanic/variable-player-powers", "/mechanic/variable-set-up", "/mechanic/worker-placement",
    "/players/6-players", "/players/solo",
  ],
  "2026-12-30T08:03Z": ["/board-games/for-10-or-more-people", "/board-games/rules-in-5-minutes"],
  "2026-12-29T21:47Z": [
    "/board-games/for-6-players-under-an-hour", "/board-games/for-6-year-olds-and-adults",
    "/board-games/for-7-players", "/board-games/for-8-players",
    "/board-games/for-8-year-olds-and-adults", "/board-games/strategy-for-4-players-under-an-hour",
  ],
};

/** The page's own last change, or that of the data it shows if that is later. */
export function lastChange(path: string, dataUpdatedAt?: string | Date): Date | undefined {
  const own = Object.keys(CHANGED).filter((time) => CHANGED[time].includes(path));
  const times = [...own, dataUpdatedAt ?? []].flat().map((time) => new Date(time).getTime());
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}
