export const SITE_URL = "https://www.findmeaboardgame.com";
export const SITE_NAME = "Find Me a Boardgame";
export const SITE_TITLE = "Board Game Finder: Players, Time & Complexity";
export const SITE_DESCRIPTION =
  "Find a board game that suits your group. Filter 1,000 top-rated games by number of players, play time and complexity, and see the best rated at every level.";

/** Who the site belongs to, as the "About" page may show it. Until it holds a name, the page gives none. */
export const SITE_OWNER: string | null = null;

/** Where visitors can ask about their records. Until it holds an email address, the "About" page gives none. */
export const SITE_CONTACT: string | null = null;

/** Says how the site works, who looks after it and where its facts come from. */
export const ABOUT_PATH = "/about";

/** The id of the part of that page on what we record about visits. */
export const PRIVACY_ID = "privacy";

/** The evening finder: "What board game should I play?" */
export const FINDER_PATH = "/what-board-game-should-i-play";

/** Where next.config.ts sends an address of the finder that holds answers. Never link to it. */
export const ANSWERED_FINDER_PATH = `${FINDER_PATH}/answered`;

/** What a group gets to see when someone sends it the finder's three games. */
export const SENT_GAMES_PATH = `${FINDER_PATH}/these-three`;

/** The id of the list of games on a page with the finder above it. */
export const FULL_LIST_ID = "full-list";
