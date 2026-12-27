import type { LandingPageConfig } from "./seo-pages";
import { ALL_GAMES, DATASET_META } from "./games";
import {
  coopForTwo,
  lighterGamesLike,
  soloForBeginners,
  workerPlacementForTwo,
  type GameList,
} from "./game-lists";

/*
 * Pages that answer one narrow question with a list and advice, without the interactive finder.
 *
 * The game data changes every week, so the texts name no game from a list and hold no number that
 * isn't worked out here. BoardGameGeek's terms don't allow its texts to be used by an AI, so
 * nothing here may be written from its descriptions.
 */

export interface QuestionPage extends LandingPageConfig {
  /** `intro` is the opening, and `initialFilters` is what the link to the finder opens. */
  group: "best" | "games-like";
  finderLinkText: string;
  /** What the reader needs to know before the first table. */
  howToRead: string;
  list: GameList;
  adviceHeading: string;
  advice: { heading: string; text: string }[];
  questions: { heading: string; text: string }[];
  /** Linked at the end of this page. Those with the finder on them link back under their opening. */
  related: { path: string; text: string }[];
  /** On a "games like" page, the name of the game that the others are compared with. */
  comparedWith?: string;
}

const TOP_GAMES = `top ${DATASET_META.gameCount.toLocaleString("en-US")}`;
const COMPLEXITY_SCALE = "Complexity runs from 1 (very simple) to 5 (very demanding).";
const BEST_FOR_WEIGHT = `“Best rated for its weight” means that no other game we picked for this page is both better rated and as easy or easier. Each group starts with its best rated.`;

const workerPlacement = workerPlacementForTwo(ALL_GAMES);
const coop = coopForTwo(ALL_GAMES);
const solo = soloForBeginners(ALL_GAMES);

const ARK_NOVA_ID = 342942;
const arkNova = ALL_GAMES.find((game) => game.id === ARK_NOVA_ID);
if (!arkNova) {
  // Stop the build rather than publish an empty page: the live site then stays as it was.
  throw new Error("Ark Nova is no longer in the game data, so /games-like/ark-nova has no list.");
}
const arkNovaGroupSizes = arkNova.bestwith.length > 0 ? arkNova.bestwith : arkNova.recommendedwith;

export const QUESTION_PAGES: QuestionPage[] = [
  {
    path: "/best/worker-placement-games-for-2-players",
    slug: "worker-placement-games-for-2-players",
    group: "best",
    label: "Worker placement for 2 players",
    title: "Best Worker Placement Games for 2 Players",
    h1: "Best Worker Placement Games for 2 Players",
    description:
      "Worker placement games that players voted best with two, not just playable. Sorted from easier to heavier, with play time and rating for each.",
    intro: `Many worker placement games let two people play. Fewer are at their best that way. Of the ${workerPlacement.pool} in BoardGameGeek’s ${TOP_GAMES} that seat two, its users voted ${workerPlacement.total} best with two players. Here they are, from easier to heavier, so you can start at the level you like.`,
    initialFilters: {
      playerCount: 2,
      bestPlayersOnly: true,
      mechanics: ["Worker Placement"],
      paretoFilter: "all",
    },
    finderLinkText: "Filter these games further in the finder",
    howToRead: `${COMPLEXITY_SCALE} ${BEST_FOR_WEIGHT}`,
    list: workerPlacement,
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
        text: `From votes, not from our opinion. We take the ${TOP_GAMES} games on BoardGameGeek, keep the worker placement games voted best with two, and sort them by complexity and rating. Where a game has several editions, we list the newest.`,
      },
    ],
    related: [
      { path: "/best/co-op-games-for-2-players", text: "Best co-op board games for 2 players" },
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
    intro: `In a cooperative game you win or lose together, which makes for a friendly evening for two. BoardGameGeek’s ${TOP_GAMES} holds ${coop.pool} that two can play, and its users voted ${coop.total} of them best with two. Those that fit in an hour come first.`,
    initialFilters: {
      playerCount: 2,
      bestPlayersOnly: true,
      mechanics: ["Cooperative Game"],
      paretoFilter: "all",
    },
    finderLinkText: "See them all in the finder",
    howToRead: `${COMPLEXITY_SCALE} ${BEST_FOR_WEIGHT}`,
    list: coop,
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
        text: `From votes, not from our opinion. We take the ${TOP_GAMES} games on BoardGameGeek, keep the cooperative ones voted best with two, and put those that take an hour or less first. Games with a traitor, or with one player against the rest, are left out. Where a game has several editions, we list the newest.`,
      },
    ],
    related: [
      {
        path: "/best/worker-placement-games-for-2-players",
        text: "Best worker placement games for 2 players",
      },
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
    intro: `Some solo games take an evening just to learn. These are at the easy end: each is rated 2 or under for complexity, on a scale that goes to 5. BoardGameGeek users recommend ${solo.pool} of its ${TOP_GAMES} games for playing alone, and only ${solo.total} of those are this easy.`,
    initialFilters: { playerCount: 1, complexityRange: [1, 2], paretoFilter: "all" },
    finderLinkText: "Filter these games further in the finder",
    howToRead: `${COMPLEXITY_SCALE} ${BEST_FOR_WEIGHT}`,
    list: solo,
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
        text: "The “Players” column shows how many each game seats. If you aren’t sure how often you’ll play alone, one that seats more is the safer buy, and “Voted best with” shows the number it suits most.",
      },
    ],
    questions: [
      {
        heading: "How is this list made?",
        text: `From votes, not from our opinion. We take the ${TOP_GAMES} games on BoardGameGeek and keep those rated 2 or under for complexity that voters recommend for one player. Any that were voted best with one come first. Where a game has several editions, we list the newest.`,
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
    title: "Board Games Like Ark Nova, Lighter Ones First",
    h1: "Board Games Like Ark Nova",
    description:
      "Games that share the most with Ark Nova, shorter and lighter ones first. See what they have in common, with complexity, play time and best player count.",
    intro: `If you love Ark Nova but can’t always give a game the whole evening, or want something gentler to share, start with the first group. Each game is matched on the mechanics and themes it shares with Ark Nova, and you can see which. All of them are recommended with ${arkNovaGroupSizes.join(" or ")} players, the number that suits Ark Nova best.`,
    initialFilters: { likeGameId: ARK_NOVA_ID, sortBy: "similarity", paretoFilter: "all" },
    finderLinkText: "See the closest matches in the finder, and filter them",
    howToRead: `${COMPLEXITY_SCALE} For comparison, Ark Nova is rated ${arkNova.complexity.toFixed(2)} and takes ${arkNova.playing_time} minutes. The closest matches come first in each group.`,
    list: lighterGamesLike(ALL_GAMES, arkNova),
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
        text: `By matching, not by opinion. We compare the mechanics and themes listed for each of the ${TOP_GAMES} games on BoardGameGeek. Rare things in common count for more, and each row names the rarest. A match means the games share parts, not that you’re certain to like both. We leave out games where everyone plays on the same side, since Ark Nova isn’t one.`,
      },
    ],
    related: [
      { path: "/category/animals", text: "All animal games" },
      { path: "/mechanic/tile-placement", text: "All tile placement games" },
    ],
    comparedWith: arkNova.name,
  },
];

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

/** Our own plain words for BoardGameGeek's categories and mechanics. Others keep its name. */
const PLAIN_TRAITS: Record<string, string> = {
  Animals: "animals",
  "Auction: Dutch": "prices that fall over time",
  Contracts: "contracts to fulfil",
  "End Game Bonuses": "end-game bonuses",
  Environmental: "an environmental theme",
  "Expiring Actions": "actions that run out",
  "Grid Coverage": "covering a grid",
  "Hand Management": "managing a hand of cards",
  "Hexagon Grid": "a hexagon grid",
  Income: "regular income",
  "Increase Value of Unchosen Resources": "unpicked options that get better",
  "Open Drafting": "picking from a shared display",
  Race: "a race to finish first",
  "Set Collection": "collecting sets",
  "Solo / Solitaire Game": "a solo mode",
  Tags: "symbols that work together",
  "Tile Placement": "placing tiles",
  "Track Movement": "moving along tracks",
  "Variable Player Powers": "different powers for each player",
  "Variable Set-up": "a different setup each time",
};

export function plainTrait(trait: string): string {
  return PLAIN_TRAITS[trait] ?? trait.toLowerCase();
}
