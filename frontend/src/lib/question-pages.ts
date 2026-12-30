import type { LandingPageConfig } from "./seo-pages";
import { ALL_GAMES, DATASET_META } from "./games";
import { pickForPage, pickMatches } from "./openings";
import {
  coopForTwo,
  gamesLike,
  soloForBeginners,
  traitsOf,
  workerPlacementForTwo,
  type GameList,
} from "./game-lists";

/*
 * Pages that answer one narrow question with a list and advice, without the interactive finder.
 *
 * The game data changes every week, so the texts name no game from a list and hold no number that
 * isn't worked out here. The games named before the opening come from openings.ts. BoardGameGeek's terms don't allow its texts to be used by an AI, so
 * nothing here may be written from its descriptions.
 */

/** The tables and texts that help someone choose from a list. */
export interface ListGuide {
  /** What the reader needs to know before the first table. */
  howToRead: string;
  list: GameList;
  adviceHeading: string;
  advice: { heading: string; text: string }[];
  questions: { heading: string; text: string }[];
}

export interface QuestionPage extends LandingPageConfig, ListGuide {
  /** `intro` is the opening, and `initialFilters` is what the link to the finder opens. */
  group: "best" | "games-like";
  finderLinkText: string;
  /** Linked at the end of this page. Those with the finder on them link back under their opening. */
  related: { path: string; text: string }[];
  /** On a "games like" page, the game that the others are compared with. */
  comparedWith?: { name: string; traitCount: number };
}

export const TOP_GAMES = `top ${DATASET_META.gameCount.toLocaleString("en-US")}`;
export const COMPLEXITY_SCALE = "Complexity runs from 1 (very simple) to 5 (very demanding).";
export const BEST_FOR_WEIGHT = `“Best rated for its weight” means that no other game we picked for the tables is both better rated and as easy or easier. Each group starts with its best rated.`;

const ARK_NOVA_ID = 342942;
const arkNova = ALL_GAMES.find((game) => game.id === ARK_NOVA_ID);
if (!arkNova) {
  // Stop the build rather than publish an empty page: the live site then stays as it was.
  throw new Error("Ark Nova is no longer in the game data, so /games-like/ark-nova has no list.");
}
const arkNovaGroupSizes = arkNova.bestwith.length > 0 ? arkNova.bestwith : arkNova.recommendedwith;

const QUESTION_TEXTS: Omit<QuestionPage, "picks">[] = [
  {
    path: "/best/worker-placement-games-for-2-players",
    slug: "worker-placement-games-for-2-players",
    group: "best",
    label: "Worker placement for 2 players",
    title: "Best Worker Placement Games for 2 Players",
    h1: "Best Worker Placement Games for 2 Players",
    description:
      "Worker placement games that players voted best with two, not just playable. Sorted from easier to heavier, with play time and rating for each.",
    intro: `Many worker placement games let two people play, but fewer are at their best that way. BoardGameGeek’s users voted these best with two, out of its ${TOP_GAMES}.`,
    initialFilters: {
      playerCount: 2,
      bestPlayersOnly: true,
      mechanics: ["Worker Placement"],
      paretoFilter: "all",
    },
    finderLinkText: "See more games like these in the finder",
    howToRead: `${COMPLEXITY_SCALE} ${BEST_FOR_WEIGHT}`,
    list: workerPlacementForTwo(ALL_GAMES),
    adviceHeading: "How to choose one for two people",
    advice: [
      {
        heading: "Think about how much you want to get in each other’s way",
        text: "In worker placement you take an action by putting a piece on it, and usually nobody else can use that spot until the round ends. With four people the board fills up fast. With two it can feel empty, unless the game closes some spaces or was made for two. If you like blocking each other, look for a tight board. If you’d rather build in peace, a roomier one suits you better.",
      },
      {
        heading: "Only ever two of you, or room for guests?",
        text: "The “Players” column shows which games seat only two. They never have to compromise for a bigger table. If friends join you now and then, pick one that seats more, and check what it was voted best with before you count on it.",
      },
      {
        heading: "Pick the weight for a weeknight, not for your best day",
        text: "If this is your first worker placement game, start in the first group. Moving up a level later is easy. A heavy game that stays on the shelf is no use to anyone.",
      },
      {
        heading: "Treat the time as a guide",
        text: "It’s the figure given for the game, and first plays usually run longer.",
      },
    ],
    questions: [
      {
        heading: "What is a worker placement game?",
        text: "You have a few pieces, called workers. On your turn you put one on a space to do what it says, such as collecting wood or building something. Spaces are limited, so the order in which you take them matters.",
      },
      {
        heading: "Are worker placement games good with two players?",
        text: "Some are. Some close part of the board when only two play, and some were designed for two. This page lists only games that voters picked as best at that number.",
      },
      {
        heading: "How is this list made?",
        text: `From votes, not from our opinion. We take the ${TOP_GAMES} games on BoardGameGeek, keep the worker placement games voted best with two, and sort them by complexity and rating. In some it’s the main thing you do, and in others one part among several. We leave out games where we know that it’s only a side element or works differently. Where a game has several editions or boxes, we usually list one.`,
      },
    ],
    related: [
      { path: "/best/co-op-games-for-2-players", text: "Best co-op board games for 2 players" },
      {
        path: "/lists/medium-weight-board-games-for-2-players",
        text: "Best medium-weight board games for 2 players",
      },
      { path: "/lists/heavy-board-games-for-2-players", text: "Best heavy board games for 2 players" },
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/mechanic/worker-placement", text: "All worker placement games" },
    ],
  },
  {
    path: "/best/co-op-games-for-2-players",
    slug: "co-op-games-for-2-players",
    group: "best",
    label: "Co-op for 2 players",
    title: "Best Co-op Board Games for 2 Players",
    h1: "Best Co-op Board Games for 2 Players",
    description:
      "Cooperative board games voted best with two players, with the ones that fit in an hour listed first. Compare complexity, play time and rating.",
    intro: `You’re both on the same side, which makes for a friendly evening. BoardGameGeek’s users voted these best with two, out of its ${TOP_GAMES}. Those that fit in an hour come first.`,
    initialFilters: {
      playerCount: 2,
      bestPlayersOnly: true,
      mechanics: ["Cooperative Game"],
      paretoFilter: "all",
    },
    finderLinkText: "See more games like these in the finder",
    howToRead: `${COMPLEXITY_SCALE} ${BEST_FOR_WEIGHT}`,
    list: coopForTwo(ALL_GAMES),
    adviceHeading: "How to choose one together",
    advice: [
      {
        heading: "Decide who does the deciding",
        text: "In some co-ops one confident player can end up running both turns. If that sounds like you two, look for games that limit what you may tell each other, or that give each of you your own hidden cards.",
      },
      {
        heading: "One evening or many?",
        text: "Some co-ops are finished in a sitting. Others tell a story over weeks and need the same two people each time. Check which kind you’re buying.",
      },
      {
        heading: "Expect to lose",
        text: "A good co-op beats you fairly often. If losing would spoil the evening, choose a lighter one and raise the difficulty later.",
      },
    ],
    questions: [
      {
        heading: "How is this list made?",
        text: `From votes, not from our opinion. We take the ${TOP_GAMES} games on BoardGameGeek, keep the cooperative ones voted best with two, and put those that take an hour or less first. We leave out games with a traitor, and games that we know aren’t mainly played together. Where a game has several editions or boxes, we usually list one.`,
      },
    ],
    related: [
      {
        path: "/best/worker-placement-games-for-2-players",
        text: "Best worker placement games for 2 players",
      },
      { path: "/lists/co-op-board-games-for-4-players", text: "Best co-op board games for 4 players" },
      { path: "/mechanic/cooperative-game", text: "All cooperative games" },
      { path: "/players/2-players", text: "All two-player games" },
    ],
  },
  {
    path: "/best/solo-board-games-for-beginners",
    slug: "solo-board-games-for-beginners",
    group: "best",
    label: "Solo games for beginners",
    title: "Best Solo Board Games for Beginners",
    h1: "Best Solo Board Games for Beginners",
    description:
      "Easy board games you can play alone, all rated 2 or under for complexity, out of 5. See which were voted best solo and which take 30 minutes or less.",
    intro: `Every game here is rated 2 or under for complexity, out of 5, and BoardGameGeek’s users recommend it for playing alone.`,
    initialFilters: { playerCount: 1, complexityRange: [1, 2], paretoFilter: "all" },
    finderLinkText: "See more games like these in the finder",
    howToRead: `${COMPLEXITY_SCALE} ${BEST_FOR_WEIGHT}`,
    list: soloForBeginners(ALL_GAMES),
    adviceHeading: "How to choose your first solo game",
    advice: [
      {
        heading: "Choose how you want to win",
        text: "Some solo games ask you to beat your own score. Others can be won or lost, like a puzzle. People who dislike chasing a score often enjoy the second kind more, so check before you buy.",
      },
      {
        heading: "Count the setup",
        text: "Playing alone, you do all of it. A small box that’s ready in two minutes gets played more than a big one that needs ten.",
      },
      {
        heading: "Will others play too?",
        text: "The “Players” column shows how many each game seats. If you aren’t sure how often you’ll play alone, one that seats more is the safer buy, and “Votes: best with” shows the number it suits most.",
      },
    ],
    questions: [
      {
        heading: "How is this list made?",
        text: `From votes, not from our opinion. We take the ${TOP_GAMES} games on BoardGameGeek and keep those rated 2 or under for complexity that voters recommend for one player. Any that were voted best with one come first. Where a game has several editions or boxes, we usually list one.`,
      },
    ],
    related: [
      { path: "/players/solo", text: "All solo games" },
      { path: "/complexity/light", text: "All light, easy-to-learn games" },
    ],
  },
  {
    path: "/games-like/ark-nova",
    slug: "ark-nova",
    group: "games-like",
    label: "Games like Ark Nova",
    title: "Board Games Like Ark Nova, with Lighter Picks",
    h1: "Board Games Like Ark Nova",
    description:
      "Games that share the most with Ark Nova: the closest matches first, then quicker and lighter ones. Compare complexity, play time and best player count.",
    intro: `The closest matches come first, then lighter games, starting with those for when you can’t give one the whole evening. All of them are recommended with ${arkNovaGroupSizes.join(" or ")} players, the number that suits Ark Nova best.`,
    initialFilters: { likeGameId: ARK_NOVA_ID, sortBy: "similarity", paretoFilter: "all" },
    finderLinkText: "See the closest matches in the finder, and filter them",
    howToRead: `${COMPLEXITY_SCALE} For comparison, Ark Nova is rated ${arkNova.complexity.toFixed(2)} and takes ${arkNova.playing_time} minutes. Each group starts with its closest match. Rare labels in common count for more, so the closest match isn’t always the one that shares the most.`,
    list: gamesLike(ALL_GAMES, arkNova),
    adviceHeading: "How to choose your next one",
    advice: [
      {
        heading: "Name the part you enjoy most",
        text: "It might be the theme, the planning, or watching something you built start to work. Few games match on everything. Knowing which part you’d miss narrows the list quickly.",
      },
      {
        heading: "Shorter and simpler aren’t the same",
        text: "A game can be quick but demanding, or easy but long. Look at both columns.",
      },
      {
        heading: "Check the number of players",
        text: "The best number for a similar game may differ from yours.",
      },
    ],
    questions: [
      {
        heading: "How is this list made?",
        text: `By matching, not by opinion. BoardGameGeek labels each game with its mechanics and themes, and we compare those labels across its ${TOP_GAMES} games. Rare ones in common count for more. The table shows how many of Ark Nova’s labels a game has too, and names a few of them in plain words. A match means the games share parts, not that you’re certain to like both. We leave out cooperative games, since Ark Nova isn’t one. Where a game has several editions or boxes, we usually list one.`,
      },
    ],
    related: [
      { path: "/lists/heavy-board-games-for-2-players", text: "Best heavy board games for 2 players" },
      { path: "/category/animals", text: "All animal games" },
      { path: "/mechanic/tile-placement", text: "All tile placement games" },
    ],
    comparedWith: { name: arkNova.name, traitCount: traitsOf(arkNova).length },
  },
];

export const QUESTION_PAGES: QuestionPage[] = QUESTION_TEXTS.map((page) => ({
  ...page,
  picks: page.comparedWith ? pickMatches(page.list) : pickForPage(ALL_GAMES, page.initialFilters),
}));

for (const page of QUESTION_PAGES) {
  if (page.list.total === 0) {
    // As above
    throw new Error(`No games for ${page.path}. Check whether BoardGameGeek renamed a mechanic.`);
  }
}

export function findQuestionPage(
  group: QuestionPage["group"],
  slug: string
): QuestionPage | undefined {
  return QUESTION_PAGES.find((page) => page.group === group && page.slug === slug);
}
