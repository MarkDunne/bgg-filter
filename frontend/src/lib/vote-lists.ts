import type { Filters, Game } from "@/types/game";
import { MAINLY_COMPETITIVE, isCooperative } from "./cooperative.ts";
import { createGroup, rank, withoutGaps, type GameList, type ListedGame } from "./game-lists.ts";
import { pickGames, type OpeningPick } from "./openings.ts";

/*
 * Pages under /lists for two or four players and one more limit: how hard, how long, or a way of
 * playing. See "Lists for two or four players" in the README. The rules at the top of
 * question-pages.ts hold here too: name no game, state no number that isn't worked out, and write
 * nothing from BoardGameGeek's descriptions or ratings.
 */

export const VOTE_LISTS_PATH = "/lists";

/** A longer list than this shows only the first few games of each group. */
const MOST_IN_FULL = 40;
const GAMES_PER_GROUP = 10;
const NOT_RECOMMENDED_SHOWN = 5;
/** Fewer than this many make no section. */
const FEWEST_NOT_RECOMMENDED = 3;

type Fits = (game: Game) => boolean;

/*
 * BoardGameGeek's labels also cover games where the thing is a side element or works in another way.
 * These have the label, but would be wrong on a page about it. Add others as they turn up.
 */

/** You fill a bag or a hand of dice here, or your deck is a small part of a larger game. */
export const NOT_ABOUT_DECK_BUILDING = new Map([
  [162886, "Spirit Island"], // Your hand of powers grows, but nothing is bought into a deck
  [249259, "War Chest"], // A bag of counters
  [368305, "Life of the Amazonia"], // A bag too
  [258210, "Blitzkrieg!"], // And another
  [235802, "Too Many Bones"], // Dice
  [231733, "Obsession"], // Guests and servants, with the house as the main thing
  [300531, "Paleo"], // You explore decks that are given
  [251661, "Oathsworn"], // An adventure
  [264220, "Tainted Grail"], // The same goes for the next four
  [269385, "The Lord of the Rings: Journeys in Middle-Earth"],
  [181530, "Runebound"],
  [280794, "Etherfields"],
  [358320, "Sleeping Gods: Distant Skies"],
  // Voters don't recommend these with two, so they would stand below the tables
  [227935, "Wonderland's War"], // A bag
  [239942, "Black Rose Wars"], // Spells for a fight on a map
  [194879, "Not Alone"], // A hand of cards that you take back
]);

/** You fight, build or solve something here, and nobody counts who holds a place. */
export const NOT_ABOUT_AREA_CONTROL = new Map([
  [115746, "War of the Ring"], // Armies take places by force
  [9609, "War of the Ring"], // The older edition
  [135219, "The Battle of Five Armies"],
  [187645, "Star Wars: Rebellion"], // A hunt for a hidden base
  [162886, "Spirit Island"], // You defend the island together
  [367498, "Horizons of Spirit Island"],
  [339789, "Welcome to the Moon"], // Each fills in a sheet
  [370591, "Dorfromantik"], // You lay one landscape together
  [350316, "Wayfarers of the South Tigris"],
  [422541, "Star Trek: Captain's Chair"],
  [10630, "Memoir '44"], // Battles
  [25417, "BattleLore"],
  [444481, "Star Wars: Battle of Hoth"],
  [21241, "Neuroshima Hex"],
  [319910, "Pagan: Fate of Roanoke"], // One hides, the other searches
  [146278, "Tash-Kalar"], // You make patterns
]);

const NUMBER_WORDS = { 2: "two", 4: "four" } as const;

interface GroupRule {
  heading: string;
  keep: Fits;
}

export interface VoteListPage {
  slug: string;
  players: 2 | 4;
  /** For the breadcrumb and for links from the other lists. */
  label: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
  /** What the page is about besides the number of players: "heavy games". */
  what: string;
  /** Whether a game belongs to `what`, for any number of players. */
  keep: Fits;
  /** Games that `keep` lets in because of their label alone. */
  leftOut?: ReadonlyMap<number, string>;
  /** For games voted best with this many. The first that fits takes a game, and one that fits none is left out. */
  groups: GroupRule[];
  /** Adds a table of games that are only recommended with this many, for a kind that has few best ones. */
  addsRecommended?: boolean;
  /** BoardGameGeek's label, where the page is about one. */
  about?: { field: "categories" | "mechanics"; name: string };
  adviceHeading: string;
  advice: { heading: string; text: string }[];
  /** Which games count as `what`, for "How is this list made?". */
  rule: string;
  finder: {
    text: string;
    filters: Partial<Filters>;
    /**
     * The mechanic's own page, instead of the home page. There, a second mechanic narrows the list to
     * games with both. On the home page it adds the games that have only the second.
     */
    path?: string;
  };
  /**
   * Older pages with the finder on them that name this list under their opening. Choose those whose
   * readers would want it, and none that is in SHORT_FINDERS while its A/B test runs. The pages in
   * question-pages.ts have their own `related`.
   */
  linkedFrom: string[];
  /** Slugs of other lists here. */
  related: string[];
  /** Pages elsewhere on the site. */
  wider: { path: string; text: string }[];
}

export interface VoteList {
  list: GameList;
  picks: OpeningPick[];
  /**
   * How players voted, counting each game once. With `leftOut`, the last two count every game that has
   * the label, because only the games voted best with this many were looked through.
   */
  votes: { best: number; recommended: number; notRecommended: number };
  /** Take this many, but voters don't recommend it. The best rated few. */
  notRecommended: Game[];
}

const shownIn = (list: GameList): ListedGame[] =>
  list.sections.flatMap((section) => section.groups.flatMap((group) => group.games));

export function buildVoteList(page: VoteListPage, games: Game[]): VoteList {
  const { players } = page;
  const kept = games.filter((game) => page.keep(game) && !page.leftOut?.has(game.id));
  const isBest: Fits = (game) => game.bestwith.includes(players);
  /** The page says that voters preferred another number, so there has to be one. */
  const isRecommended: Fits = (game) =>
    !isBest(game) && game.bestwith.length > 0 && game.recommendedwith.includes(players);
  const isAdvisedAgainst: Fits = (game) =>
    game.min_players <= players &&
    game.max_players >= players &&
    game.bestwith.length > 0 &&
    game.recommendedwith.length > 0 &&
    ![...game.bestwith, ...game.recommendedwith].includes(players);

  const isBetterWithMore: Fits = (game) =>
    isRecommended(game) && game.bestwith.every((count) => count > players);

  const rules = [
    ...page.groups.map(({ heading, keep }) => ({
      heading,
      keep: (game: Game) => isBest(game) && keep(game),
    })),
    ...(page.addsRecommended
      ? [{ heading: `Voted best for more players, but recommended for ${NUMBER_WORDS[players]}`, keep: isBetterWithMore }]
      : []),
  ];
  const ruleOf = (game: Game) => rules.find(({ keep }) => keep(game));
  const chosen = rank(kept.filter((game) => ruleOf(game) !== undefined));
  const limit = chosen.length > MOST_IN_FULL ? GAMES_PER_GROUP : Infinity;
  const list: GameList = {
    sections: withoutGaps([
      {
        heading: "The games",
        groups: rules.map((rule) =>
          createGroup(rule.heading, chosen.filter(({ game }) => ruleOf(game) === rule), limit)
        ),
      },
    ]),
    total: chosen.length,
  };

  const best = rank(kept.filter(isBest)).map(({ game }) => game);
  // A newer edition can be voted best where the older one isn't
  const others = (from: Game[], fits: Fits) =>
    rank(from.filter((game) => isBest(game) || fits(game)))
      .map(({ game }) => game)
      .filter((game) => !isBest(game));
  const labelled = games.filter(page.keep);
  const notRecommended = others(kept, isAdvisedAgainst);
  return {
    list,
    picks: pickGames(
      shownIn(list).map(({ game }) => game).filter(isBest),
      page.about,
      players === 2
    ),
    votes: {
      best: best.length,
      recommended: others(labelled, isRecommended).length,
      notRecommended: others(labelled, isAdvisedAgainst).length,
    },
    notRecommended:
      notRecommended.length < FEWEST_NOT_RECOMMENDED ? [] : notRecommended.slice(0, NOT_RECOMMENDED_SHOWN),
  };
}

export const voteListPath = ({ slug }: VoteListPage) => `${VOTE_LISTS_PATH}/${slug}`;

export const findVoteListPage = (slug: string): VoteListPage | undefined =>
  VOTE_LIST_PAGES.find((page) => page.slug === slug);

/** As the pages show it, so that no "3.50" is missing from the heavy games. */
const weight = (game: Game) => Number(game.complexity.toFixed(2));
const isHeavy: Fits = (game) => weight(game) >= 3.5;
const isMedium: Fits = (game) => weight(game) >= 2.75 && weight(game) < 3.5;

/** BoardGameGeek gives a playing time of 0 where it has none, and such a game suits no limit. */
const takes =
  (from: number, to = Infinity): Fits =>
  (game) =>
    game.playing_time > 0 && game.playing_time >= from && game.playing_time <= to;

/** The label says "cooperative" for games with a traitor too, so those are in neither group. */
const isAgainstEachOther: Fits = (game) =>
  !game.mechanics.includes("Cooperative Game") || MAINLY_COMPETITIVE.has(game.id);
const isForTwoOnly: Fits = (game) => game.max_players === 2;
const everyGame: Fits = () => true;

const AGAINST_OR_TOGETHER: GroupRule[] = [
  { heading: "Against each other", keep: isAgainstEachOther },
  { heading: "On the same side", keep: isCooperative },
];

const forTwo: Partial<Filters> = { playerCount: 2, bestPlayersOnly: true, paretoFilter: "all" };
const forFour: Partial<Filters> = { playerCount: 4, bestPlayersOnly: true, paretoFilter: "all" };

export const VOTE_LIST_PAGES: VoteListPage[] = [
  {
    slug: "heavy-board-games-for-2-players",
    players: 2,
    label: "Heavy games for 2 players",
    title: "Best Heavy Board Games for 2 Players, by Player Vote",
    h1: "Best Heavy Board Games for 2 Players",
    description:
      "Heavy board games that players voted best with two, with those that fit in two hours first. Also: big names that voters don’t recommend with two.",
    intro:
      "All of these are rated 3.5 or more for complexity, out of 5, and were voted best for two players. Those that fit in two hours come first.",
    what: "heavy games",
    keep: isHeavy,
    groups: [
      { heading: "Two hours or less", keep: takes(1, 120) },
      { heading: "Over two hours", keep: takes(121) },
    ],
    adviceHeading: "How to choose a heavy game for two",
    advice: [
      {
        heading: "Count on a longer first game",
        text: "The time given suits people who know the rules. The first time, you’ll stop to look things up, so choose from the first table for a weeknight and keep the long ones for a free day.",
      },
      {
        heading: "Learn it before you sit down",
        text: "With two there is nobody else to ask. If one of you has read the rules beforehand, the evening starts with playing. If both have, you’ll catch each other’s mistakes.",
      },
      {
        heading: "Decide how directly you want to fight",
        text: "With two, whatever hurts the other helps you. Some people love that in a long game, and for others three hours of it is too much. If you aren’t sure, look for one where you win together, or where you each build something of your own.",
      },
    ],
    rule: "Heavy means a complexity of 3.5 or more, as BoardGameGeek’s users rate it. A game without a playing time isn’t in the tables.",
    finder: { text: "See all the heavy games for two in the finder", filters: { ...forTwo, complexityRange: [3.5, 5] } },
    linkedFrom: [],
    related: ["medium-weight-board-games-for-2-players", "long-board-games-for-2-players", "heavy-board-games-for-4-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/complexity/heavy", text: "All heavy games" },
    ],
  },
  {
    slug: "medium-weight-board-games-for-2-players",
    players: 2,
    label: "Medium-weight games for 2",
    title: "Best Medium-Weight Board Games for 2 Players",
    h1: "Best Medium-Weight Board Games for 2 Players",
    description:
      "Board games with plenty to think about, but easier than the heavy ones, all voted best with two. Sorted by time, with complexity and rating for each.",
    intro:
      "These are rated from 2.75 to under 3.5 for complexity, out of 5, and were voted best for two players. The shortest come first.",
    what: "medium-weight games",
    keep: isMedium,
    groups: [
      { heading: "An hour or less", keep: takes(1, 60) },
      { heading: "Up to an hour and a half", keep: takes(61, 90) },
      { heading: "Longer than that", keep: takes(91) },
    ],
    adviceHeading: "How to choose a medium game for two",
    advice: [
      {
        heading: "Start with the evening you have",
        text: "Medium games differ more in length than in difficulty. An hour fits after dinner. Two hours need a table that you can leave alone until you’re done.",
      },
      {
        heading: "Will you play it often?",
        text: "Two people who play one game again and again soon know its tricks. Look for one that changes from game to game, through its cards, its map or the side you play.",
      },
      {
        heading: "Coming from lighter games?",
        text: "Take one step at a time. In this range, a game near the lower end asks for a few more decisions, and one near the upper end for a plan.",
      },
    ],
    rule: "Medium means a complexity from 2.75 to under 3.5, as BoardGameGeek’s users rate it. A game without a playing time isn’t in the tables.",
    finder: { text: "See all the medium games for two in the finder", filters: { ...forTwo, complexityRange: [2.75, 3.5] } },
    linkedFrom: [],
    related: ["heavy-board-games-for-2-players", "deck-building-games-for-2-players", "quick-board-games-for-2-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/complexity/medium", text: "All medium games" },
    ],
  },
  {
    slug: "quick-board-games-for-2-players",
    players: 2,
    label: "Quick games for 2 players",
    title: "Quick 2-Player Board Games: 30 Minutes or Less",
    h1: "Quick Board Games for 2 Players",
    description:
      "Board and card games for two that take 30 minutes or less, all voted best with two. The quickest come first, with complexity and rating for each.",
    intro:
      "Each of these takes half an hour or less, and was voted best for two players. The first table holds those that take 20 minutes at most.",
    what: "games of 30 minutes or less",
    keep: takes(1, 30),
    groups: [
      { heading: "20 minutes or less", keep: takes(1, 20) },
      { heading: "Up to half an hour", keep: takes(21, 30) },
    ],
    adviceHeading: "How to choose a quick game for two",
    advice: [
      {
        heading: "Quick doesn’t mean easy",
        text: "Some short games take a minute to explain, and others have a stack of cards to get to know. If you want to start at once, look for a complexity under 2.",
      },
      {
        heading: "Think of the second round",
        text: "A short game is often played twice, with the loser asking for another go. Choose one that is packed up and dealt again in a moment.",
      },
      {
        heading: "Where will you play?",
        text: "For a café or a train, you want a few cards and no board. The number of minutes doesn’t tell you how much room a game takes, so look at a picture of it on the table.",
      },
    ],
    rule: "Quick means that BoardGameGeek gives a playing time of 30 minutes or less.",
    finder: { text: "See all the quick games for two in the finder", filters: { ...forTwo, maxPlayTime: 30 } },
    linkedFrom: ["/category/card-game"],
    related: ["abstract-strategy-games-for-2-players", "medium-weight-board-games-for-2-players", "quick-board-games-for-4-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/complexity/light", text: "All light, easy-to-learn games" },
    ],
  },
  {
    slug: "long-board-games-for-2-players",
    players: 2,
    label: "Long games for 2 players",
    title: "Long Board Games for 2 Players: 3 Hours and More",
    h1: "Long Board Games for 2 Players",
    description:
      "Board games that can take three hours or more, all voted best with two. Games against each other are listed apart from those on the same side.",
    intro:
      "Each of these can take three hours or more, and was voted best for two players. Games against each other come first, then those in which you’re on the same side.",
    what: "games of three hours or more",
    keep: takes(180),
    groups: AGAINST_OR_TOGETHER,
    adviceHeading: "How to choose a long game for two",
    advice: [
      {
        heading: "One long day, or many evenings?",
        text: "Some long games are played from start to finish. Others are a story in chapters, and the time given may be for one chapter or for all of them. Check which kind it is before you clear a day.",
      },
      {
        heading: "Find a table that can stay as it is",
        text: "If you can leave a game set up overnight, nearly every long game becomes possible. If you can’t, look for one that says how to save and pack it.",
      },
      {
        heading: "Losing slowly is hard",
        text: "In a long duel, one of you may know after an hour how it will end. Agree beforehand that it’s fine to give up and start again.",
      },
    ],
    rule: "Long means that BoardGameGeek gives a playing time of three hours or more. Where it gives a range, we take the longest, so two people may be done sooner.",
    finder: { text: "See all the games for two in the finder", filters: forTwo },
    linkedFrom: ["/category/wargame"],
    related: ["heavy-board-games-for-2-players", "deck-building-games-for-2-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/best/co-op-games-for-2-players", text: "Best co-op board games for 2 players" },
    ],
  },
  {
    slug: "deck-building-games-for-2-players",
    players: 2,
    label: "Deck-building for 2 players",
    title: "Best 2-Player Deck-Building Games, by Player Vote",
    h1: "Best Deck-Building Games for 2 Players",
    description:
      "Deck-building games that players voted best with two: first those against each other, then those you win together. See time, complexity and rating.",
    intro:
      "In a deck-building game, you start with a weak deck and make it better while you play. These were voted best for two players. Games against each other come first, then those in which you win or lose together.",
    what: "deck-building games",
    keep: (game) => game.mechanics.includes("Deck, Bag, and Pool Building"),
    leftOut: NOT_ABOUT_DECK_BUILDING,
    groups: AGAINST_OR_TOGETHER,
    about: { field: "mechanics", name: "Deck, Bag, and Pool Building" },
    adviceHeading: "How to choose a deck builder for two",
    advice: [
      {
        heading: "Do you want to be attacked?",
        text: "In some duels your cards hit the other player until one of you is out. In others you race for points and hardly touch each other. That makes more of a difference to the evening than the theme.",
      },
      {
        heading: "Cards alone, or a board too?",
        text: "In the simplest ones, the deck is the whole game. In others it moves you over a map or leads your troops. If you’ve tired of buying and shuffling, look for one of those.",
      },
      {
        heading: "Look at the box before the expansions",
        text: "Deck builders have more expansions than most games. Play the first box until you know its cards by heart. Then you’ll know what you want more of.",
      },
    ],
    rule: "BoardGameGeek has one label for building a deck, a bag or a pool of dice. We leave out games where we know that you fill a bag, collect dice, or that the deck is only a side element.",
    finder: {
      text: "See more “Deck, Bag, and Pool Building” games voted best for two players",
      filters: { ...forTwo, mechanics: ["Deck, Bag, and Pool Building"] },
      path: "/mechanic/deck-bag-and-pool-building",
    },
    linkedFrom: ["/mechanic/deck-bag-and-pool-building"],
    related: ["area-control-games-for-2-players", "quick-board-games-for-2-players", "medium-weight-board-games-for-2-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/mechanic/deck-bag-and-pool-building", text: "All deck-building and bag-building games" },
    ],
  },
  {
    slug: "abstract-strategy-games-for-2-players",
    players: 2,
    label: "Abstract strategy for 2",
    title: "Best Abstract Strategy Games for 2 Players",
    h1: "Best Abstract Strategy Games for 2 Players",
    description:
      "Abstract strategy games that players voted best with two. Those for two alone come first, then those that also seat three or four, such as tile games.",
    intro:
      "Mostly few rules, and a lot to think about. Players voted these best with two. Those made for two alone come first, then those that also take three or four.",
    what: "abstract strategy games",
    keep: (game) => game.categories.includes("Abstract Strategy"),
    groups: [
      { heading: "For two only", keep: isForTwoOnly },
      { heading: "Also for three or four", keep: everyGame },
    ],
    about: { field: "categories", name: "Abstract Strategy" },
    adviceHeading: "How to choose an abstract game",
    advice: [
      {
        heading: "Are you equally good?",
        text: "In a game without luck, the better player nearly always wins. If one of you has played for years, look for a game with a handicap, or for one where you draw tiles or cards.",
      },
      {
        heading: "Duel or puzzle?",
        text: "In the first table, many games are about attacking, blocking or surrounding each other. In the second, many are quieter: you each fill a board of your own, and meet only when you want the same piece.",
      },
      {
        heading: "It can stay on the table",
        text: "Many abstract games have fine pieces and hardly any setup. One that you like to look at, and can leave out, is played more often than one in a cupboard.",
      },
    ],
    rule: "Abstract means that BoardGameGeek files the game under “Abstract Strategy”. It uses the word generously, so some of these have a light theme or some luck.",
    finder: {
      text: "See more games like these in the finder",
      filters: { ...forTwo, categories: ["Abstract Strategy"] },
    },
    linkedFrom: ["/mechanic/tile-placement"],
    related: ["quick-board-games-for-2-players", "area-control-games-for-2-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/mechanic/tile-placement", text: "All tile placement games" },
    ],
  },
  {
    slug: "area-control-games-for-2-players",
    players: 2,
    label: "Area control for 2 players",
    title: "Best Area Control Games for 2 Players, by Player Vote",
    h1: "Best Area Control Games for 2 Players",
    description:
      "Area control needs a crowd? Not these. Games about holding places that players voted best with two, from quick card duels to long struggles over a map.",
    intro:
      "In area control you compete for places on a map, or for rows of cards. It’s known as something for a full table, but players voted these best with two. The shortest come first.",
    what: "area control games",
    keep: (game) => game.mechanics.includes("Area Majority / Influence"),
    leftOut: NOT_ABOUT_AREA_CONTROL,
    groups: [
      { heading: "Half an hour or less", keep: takes(1, 30) },
      { heading: "Up to an hour and a half", keep: takes(31, 90) },
      { heading: "Longer than that", keep: takes(91) },
    ],
    about: { field: "mechanics", name: "Area Majority / Influence" },
    adviceHeading: "How to choose area control for two",
    advice: [
      {
        heading: "Why two is hard for this kind of game",
        text: "With four, whoever leads gets stopped by the others. With two, nobody steps in, so a small lead can grow until it decides the game. Games made for two have to deal with that in their rules, so they’re the safest place to start.",
      },
      {
        heading: "A map or a row of cards?",
        text: "The idea works without a map as well. In many short games you play cards to several places at once, and whoever has more there wins it. That is a good way to find out whether you like it.",
      },
      {
        heading: "Check what changes with two",
        text: "A game for two to five may use a smaller map or an extra, neutral side when only two play. If you’ll nearly always be two, choose one where that isn’t needed.",
      },
    ],
    rule: "Area control means BoardGameGeek’s label “Area Majority / Influence”. We leave out games where we know that you conquer by battle alone, play together, or do something else most of the time.",
    finder: {
      text: "See more “Area Majority / Influence” games voted best for two players",
      filters: { ...forTwo, mechanics: ["Area Majority / Influence"] },
      path: "/mechanic/area-majority-influence",
    },
    linkedFrom: ["/mechanic/area-majority-influence", "/category/wargame"],
    related: ["deck-building-games-for-2-players", "abstract-strategy-games-for-2-players", "long-board-games-for-2-players"],
    wider: [
      { path: "/players/2-players", text: "All two-player games" },
      { path: "/mechanic/area-majority-influence", text: "All area control and majority games" },
    ],
  },
  {
    slug: "heavy-board-games-for-4-players",
    players: 4,
    label: "Heavy games for 4 players",
    title: "Best Heavy Board Games for 4 Players, by Player Vote",
    h1: "Best Heavy Board Games for 4 Players",
    description:
      "Heavy board games that players voted best with four, sorted by how long they take. Also: big names that take four, but that voters don’t recommend that way.",
    intro:
      "All of these are rated 3.5 or more for complexity, out of 5, and were voted best for four players. Those that fit in two hours come first.",
    what: "heavy games",
    keep: isHeavy,
    groups: [
      { heading: "Two hours or less", keep: takes(1, 120) },
      { heading: "Over two and up to three hours", keep: takes(121, 180) },
      { heading: "Longer than three hours", keep: takes(181) },
    ],
    adviceHeading: "How to choose a heavy game for four",
    advice: [
      {
        heading: "You wait for three others",
        text: "In a heavy game most of the evening goes into thinking, and three quarters of it is other people’s. If somebody at your table takes long turns, choose a shorter game than you would with two.",
      },
      {
        heading: "Everyone has to want it",
        text: "One person who gave in will be bored for hours. Ask before you choose. If only three are keen, a heavy game for three is the better evening.",
      },
      {
        heading: "Send the rules round first",
        text: "Teaching a heavy game can take as long as a light game takes to play. If all four have watched or read the rules at home, you save the first part of the evening.",
      },
    ],
    rule: "Heavy means a complexity of 3.5 or more, as BoardGameGeek’s users rate it. A game without a playing time isn’t in the tables.",
    finder: { text: "See all the heavy games for four in the finder", filters: { ...forFour, complexityRange: [3.5, 5] } },
    linkedFrom: ["/category/economic"],
    related: ["heavy-board-games-for-2-players", "co-op-board-games-for-4-players"],
    wider: [
      { path: "/players/4-players", text: "All four-player games" },
      { path: "/complexity/heavy", text: "All heavy games" },
    ],
  },
  {
    slug: "co-op-board-games-for-4-players",
    players: 4,
    label: "Co-op for 4 players",
    title: "Best Co-op Board Games for 4 Players, by Player Vote",
    h1: "Best Co-op Board Games for 4 Players",
    description:
      "Cooperative board games that players voted best with four, from quick card games to whole evenings. Also: popular co-ops that voters don’t recommend with four.",
    intro:
      "Four against the game. Players voted these co-ops best with four, while many others are at their best with one or two. The shortest come first.",
    what: "co-ops",
    keep: isCooperative,
    groups: [
      { heading: "Half an hour or less", keep: takes(1, 30) },
      { heading: "Up to an hour", keep: takes(31, 60) },
      { heading: "Longer than an hour", keep: takes(61) },
    ],
    adviceHeading: "How to choose a co-op for four",
    advice: [
      {
        heading: "Give everybody something to decide",
        text: "With four, it’s easy for two people to plan and two to watch. Games in which you may not say everything, or in which all act at the same time, keep all four busy.",
      },
      {
        heading: "Will it be the same four?",
        text: "Some co-ops go on from one evening to the next. They’re wonderful with a steady group, and a nuisance if somebody can’t come. For a changing table, choose one that ends the same night.",
      },
      {
        heading: "Start easier than you think",
        text: "With four, a plan has more places to go wrong. Most co-ops let you choose how hard it is. Win once, then turn it up.",
      },
    ],
    rule: "We leave out games with a traitor, and games that we know aren’t mainly played together. A game without a playing time isn’t in the tables.",
    finder: {
      text: "See more cooperative games voted best for four players",
      filters: { ...forFour, mechanics: ["Cooperative Game"] },
      path: "/mechanic/cooperative-game",
    },
    linkedFrom: ["/category/adventure", "/mechanic/scenario-mission-campaign-game"],
    related: ["party-games-for-4-players", "quick-board-games-for-4-players", "heavy-board-games-for-4-players"],
    wider: [
      { path: "/mechanic/cooperative-game", text: "All cooperative games" },
      { path: "/best/co-op-games-for-2-players", text: "Best co-op board games for 2 players" },
      { path: "/players/4-players", text: "All four-player games" },
    ],
  },
  {
    slug: "party-games-for-4-players",
    players: 4,
    label: "Party games for 4 players",
    title: "Party Games for 4 People That Work with Only Four",
    h1: "Party Games for 4 Players",
    description:
      "Most party games want a crowd. These are the ones that players voted best with four, then others that they recommend with four. See time and rating for each.",
    intro:
      "Most party games want a crowd. Players voted the ones in the first table best with four. Those in the second are better with more people, but voters recommend them with four too.",
    what: "party games",
    keep: (game) => game.categories.includes("Party Game"),
    groups: [{ heading: "Games voted best for four players", keep: everyGame }],
    addsRecommended: true,
    about: { field: "categories", name: "Party Game" },
    adviceHeading: "How to choose a party game for four",
    advice: [
      {
        heading: "Teams of two are small teams",
        text: "Many party games split the table in two. With four, that leaves one person to give the clue and one to guess, so nobody can hide. Shy guests may prefer a game that everyone plays for themselves.",
      },
      {
        heading: "Beware of games that live on noise",
        text: "Games about voting or finding a liar need enough suspects, and with four there are few. Drawing, guessing words and testing your luck lose less.",
      },
      {
        heading: "Might more people come?",
        text: "The “Players” column shows how far a game goes. One that is good with four and still takes eight is the safer one to bring.",
      },
    ],
    rule: "Party games are those that BoardGameGeek files under “Party Game”.",
    finder: {
      text: "See all the party games for four in the finder",
      filters: { ...forFour, bestPlayersOnly: false, categories: ["Party Game"] },
    },
    linkedFrom: ["/category/deduction"],
    related: ["quick-board-games-for-4-players", "co-op-board-games-for-4-players"],
    wider: [
      { path: "/players/4-players", text: "All four-player games" },
      { path: "/players/6-players", text: "Best board games for 6 players" },
    ],
  },
  {
    slug: "quick-board-games-for-4-players",
    players: 4,
    label: "Quick games for 4 players",
    title: "Quick Board Games for 4 Players: 30 Minutes or Less",
    h1: "Quick Board Games for 4 Players",
    description:
      "Board and card games for four that take 30 minutes or less, all voted best with four. The quickest come first, with complexity and rating for each.",
    intro:
      "Each of these takes half an hour or less, and was voted best for four players. The first table holds those that take 20 minutes at most.",
    what: "games of 30 minutes or less",
    keep: takes(1, 30),
    groups: [
      { heading: "20 minutes or less", keep: takes(1, 20) },
      { heading: "Up to half an hour", keep: takes(21, 30) },
    ],
    adviceHeading: "How to choose a quick game for four",
    advice: [
      {
        heading: "What is it for?",
        text: "Before a longer game, you want something that anybody can join late. After one, you want something that nobody has to think about. As the whole evening, two or three different short games are more fun than one played three times.",
      },
      {
        heading: "Add the explaining",
        text: "Half an hour of play with ten minutes of rules is no longer quick. If the game is new to the table, stay under a complexity of 1.5.",
      },
      {
        heading: "Four can also be two and two",
        text: "Some short games are played in pairs across the table. That suits two couples, and it helps somebody who is new.",
      },
    ],
    rule: "Quick means that BoardGameGeek gives a playing time of 30 minutes or less.",
    finder: { text: "See all the quick games for four in the finder", filters: { ...forFour, maxPlayTime: 30 } },
    linkedFrom: ["/category/card-game"],
    related: ["party-games-for-4-players", "co-op-board-games-for-4-players", "quick-board-games-for-2-players"],
    wider: [
      { path: "/players/4-players", text: "All four-player games" },
      { path: "/board-games/strategy-for-4-players-under-an-hour", text: "Strategy games for 4 players in under an hour" },
    ],
  },
];
