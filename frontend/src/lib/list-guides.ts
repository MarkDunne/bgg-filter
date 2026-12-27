import type { LandingPageConfig } from "./seo-pages";
import { ALL_GAMES } from "./games";
import {
  bestAtEveryLevel,
  bestSolo,
  bestWithByComplexity,
  bestWithSix,
  cooperativeGames,
  type GameList,
} from "./game-lists";
import { COMPLEXITY_SCALE, TOP_GAMES, type ListGuide } from "./question-pages";

/*
 * Tables and advice for pages that also have the interactive finder. The rules at the top of
 * question-pages.ts hold here too: name no game, state no number, use no BoardGameGeek text.
 */

export interface FinderPageGuide extends ListGuide {
  /** Over the finder, which comes after the tables and the advice. */
  finderHeading: string;
  finderNote: string;
}

type GuidedPage = Pick<LandingPageConfig, "title" | "h1" | "description" | "intro"> & {
  label?: string;
  guide: FinderPageGuide;
};

const ONE_BOX = "Where a game has several editions or boxes, we usually list one.";

function howVotesWork(count: string, order: string): ListGuide["questions"][number] {
  return {
    heading: "How is this list made?",
    text: `From votes, not from our opinion. BoardGameGeek’s users vote on how many players each game is best with. We take its ${TOP_GAMES} games, keep those voted best with ${count}, and ${order}. ${ONE_BOX}`,
  };
}

/** What replaces the standard texts of a page in seo-pages.ts, by its path. */
export const GUIDED_PAGES: Record<string, GuidedPage> = {
  "/players/solo": {
    title: "Best Solo Board Games, by Player Vote",
    h1: "Best Solo Board Games",
    description:
      "Board games voted best with one player, from long adventures to quick puzzles. Compare complexity, play time and rating, and see how to choose one.",
    intro: `Plenty of games can be played alone. These are the ones in BoardGameGeek’s ${TOP_GAMES} that its users voted best with one player. The heaviest come first, and the easy ones last.`,
    guide: {
      howToRead: COMPLEXITY_SCALE,
      list: bestSolo(ALL_GAMES),
      adviceHeading: "How to choose a solo game",
      advice: [
        {
          heading: "Be honest about setup",
          text: "You’ll lay out and pack away everything yourself. For a short evening, that matters as much as the play time.",
        },
        {
          heading: "Story, puzzle or score?",
          text: "Some solo games are adventures, some are puzzles you can lose, and some ask you to beat your last score. Decide which you’d come back to.",
        },
        {
          heading: "Only ever you, or company now and then?",
          text: "The “Players” column shows which games are for one person only. If others join you sometimes, pick one that seats more, and check what else it was voted best with.",
        },
      ],
      questions: [howVotesWork("one player", "sort them by complexity and rating")],
      finderHeading: "All the games voted best with one player",
      finderNote:
        "Narrow them down by time, complexity or theme, or add the games that also play well alone.",
    },
  },
  "/players/3-players": {
    title: "Best 3-Player Board Games, by Player Vote",
    h1: "Best Board Games for 3 Players",
    description:
      "Board games voted best with three players, not just playable. Compare them by complexity, play time and rating, from easy family games to heavy strategy.",
    intro: `Three is a fine number for board games: enough company to make it lively, and little waiting. These are the ones in BoardGameGeek’s ${TOP_GAMES} that its users voted best with three players. They run from easy to heavy.`,
    guide: {
      howToRead: COMPLEXITY_SCALE,
      list: bestWithByComplexity(ALL_GAMES, 3),
      adviceHeading: "How to choose one for three people",
      advice: [
        {
          heading: "Beware of two against one",
          text: "In games about attacking each other, two players can gang up, or the one in last place can decide who wins. If that would sour the evening, choose a game where you mostly build your own thing, or a co-op.",
        },
        {
          heading: "Will it always be three?",
          text: "The “Voted best with” column shows which games also suit two or four. They’re the safer buy if your group changes.",
        },
        {
          heading: "Pick a weight that everyone likes",
          text: "With three, one person who is lost or bored is a third of the table. If you aren’t sure, start one group lighter than you would choose for yourself.",
        },
      ],
      questions: [howVotesWork("three", "sort them by complexity and rating")],
      finderHeading: "All the games voted best with three",
      finderNote:
        "Narrow them down by time, complexity or theme, or add the games that also play well with three.",
    },
  },
  "/players/5-players": {
    title: "Best 5-Player Board Games, by Player Vote",
    h1: "Best Board Games for 5 Players",
    description:
      "Board games voted best with five players, not just playable. Compare party games, family games and strategy games by complexity, play time and rating.",
    intro: `Five is an awkward number. Many games stop at four, and others seat five but drag. These are the ones in BoardGameGeek’s ${TOP_GAMES} that its users voted best with five players. They run from easy to heavy.`,
    guide: {
      howToRead: COMPLEXITY_SCALE,
      list: bestWithByComplexity(ALL_GAMES, 5),
      adviceHeading: "How to choose one for five people",
      advice: [
        {
          heading: "Watch the waiting",
          text: "With five, the gap between your turns grows. Games where everyone acts at once, or where you deal and bargain on other people’s turns, keep the table awake.",
        },
        {
          heading: "Look at the time first",
          text: "The more people you have, the more likely it is that someone needs to leave. The time given for a game is a guide, and five people often take longer, above all the first time.",
        },
        {
          heading: "New players at the table?",
          text: "Stay with the easy games, or those that are easier to learn. One person learning a heavy game slows down four others.",
        },
      ],
      questions: [howVotesWork("five", "sort them by complexity and rating")],
      finderHeading: "All the games voted best with five",
      finderNote:
        "Narrow them down by time, complexity or theme, or add the games that also play well with five.",
    },
  },
  "/players/6-players": {
    title: "Best 6-Player Board Games: Strategy and Party",
    h1: "Best Board Games for 6 Players",
    description:
      "Board games voted best with six players. Games with more to think about are listed apart from party and other light games, with play time and rating for each.",
    intro: `Many of the games that suit six are party games. If that’s what you want, they’re in the second table. First come the games with more to think about. All of them are in BoardGameGeek’s ${TOP_GAMES}, and its users voted them best with six players.`,
    guide: {
      howToRead: COMPLEXITY_SCALE,
      list: bestWithSix(ALL_GAMES),
      adviceHeading: "How to choose one for six people",
      advice: [
        {
          heading: "Have you got the whole evening?",
          text: "Many of the bigger games that shine with six are long. Look at the time before you invite people.",
        },
        {
          heading: "Or split the table",
          text: "Two games for three can be a better night than one long game for six, especially if some of you are new.",
        },
        {
          heading: "Got a mixed crowd?",
          text: "Choose something you can explain in five minutes, and that people can join late.",
        },
      ],
      questions: [
        howVotesWork(
          "six",
          "split them by complexity: 2.0 and up in the first table, and under 2.0 in the second"
        ),
      ],
      finderHeading: "All the games voted best with six",
      finderNote:
        "Narrow them down by time, complexity or theme, or add the games that also play well with six.",
    },
  },
  "/mechanic/cooperative-game": {
    label: "Cooperative Games",
    title: "Best Cooperative Board Games, Easy to Heavy",
    h1: "Best Cooperative Board Games",
    description:
      "Cooperative board games, where everyone is on the same side, grouped from easy to heavy. See play time, rating and how many players each is best with.",
    intro: `Everyone is on the same side, against the game. That makes co-ops a good choice for mixed groups, and for people who don’t enjoy beating each other. These are from BoardGameGeek’s ${TOP_GAMES}, and run from easy to heavy.`,
    guide: {
      howToRead: COMPLEXITY_SCALE,
      list: cooperativeGames(ALL_GAMES),
      adviceHeading: "How to choose a co-op",
      advice: [
        {
          heading: "Match it to your number",
          text: "Co-ops change a lot with the size of the group. Check “Voted best with” before you choose. There’s a separate page of co-ops for two, linked at the top.",
        },
        {
          heading: "One bossy player can spoil it",
          text: "If your group has one, look for games that limit what you may say to each other, or that play against a clock.",
        },
        {
          heading: "One evening or many?",
          text: "Some co-ops are finished in a sitting. Others tell a story over many evenings, and are best with the same people each time. Check which kind you’re buying.",
        },
      ],
      questions: [
        {
          heading: "What is a cooperative board game?",
          text: "A game that the players take on together, instead of against each other. The rules, the cards or a clock work against you. In some, each player also has a private goal, but nobody wins by beating the others.",
        },
        {
          heading: "How is this list made?",
          text: `By rating, not by our opinion. We take the ${TOP_GAMES} games on BoardGameGeek, keep the cooperative ones, and sort them by complexity and rating. We leave out games with a traitor, and games that we know are mainly played against each other, even if they can also be played together. ${ONE_BOX}`,
        },
      ],
      finderHeading: "Every game with a cooperative side",
      finderNote:
        "This list goes by BoardGameGeek’s labels. So it’s longer than the tables, and also has games with a traitor, and games that are mainly competitive but can be played together.",
    },
  },
};

export const HOME_LIST: { howToRead: string; list: GameList } = {
  howToRead: `Pick the level you like. For each game here, nothing else in the ${TOP_GAMES} is both better rated and as easy or easier. That is what a Goldilocks Score of 1 means. ${COMPLEXITY_SCALE}`,
  list: bestAtEveryLevel(ALL_GAMES),
};

for (const [path, { list }] of [
  ...Object.entries(GUIDED_PAGES).map(([path, page]) => [path, page.guide] as const),
  ["/", HOME_LIST] as const,
]) {
  if (list.total === 0) {
    // Stop the build rather than publish an empty page: the live site then stays as it was.
    throw new Error(`No games for the tables on ${path}. Check the game data.`);
  }
}
