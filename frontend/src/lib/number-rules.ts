/**
 * What the rulebooks of some games change for one number of players, for the page about that number.
 * It runs only on data/finder-games.json, like own-lists.ts, so nothing here may import
 * BoardGameGeek's data.
 *
 * Many sentences are the finder's own `tableNotes`: correct them there. Add a game only for what its
 * rules say, and not for how good it is with that number. Notes such as "With two, there are fewer
 * pots to envy" are our judgement. The rulebook beside a game has to hold the rule.
 */
import { gamePage, noteText, pageLanguage, type FinderGame } from "./evening-finder.ts";

/** A game whose sentence is the finder's note, or one with a sentence of its own. */
type Entry =
  | string
  | {
      name: string;
      /** For a rule that the finder has no note on, or whose note there leaves out something that matters here. */
      text: string;
    };

interface NumberRules {
  players: number;
  heading: string;
  intro: string;
  /** By what happens, since that is what people can choose by. */
  groups: { heading: string; games: Entry[] }[];
}

/** By the path of the page. */
const NUMBER_RULES: Record<string, NumberRules> = {
  "/players/2-players": {
    players: 2,
    heading: "What changes when only two of you play",
    intro:
      "Do you have a game for more people, or are you thinking of buying one? The rules of these games say what changes when only two play. We took that from the publishers’ rulebooks, not from BoardGameGeek. These games are here for that change, not because they are good with two. The games voted best with two are in the list above.",
    groups: [
      {
        heading: "The game adds a rival",
        games: [
          {
            name: "Acquire",
            text: "With two, Renegade’s edition lets the bank play along as a third shareholder, and a drawn tile decides how many shares it holds.",
          },
          {
            name: "El Grande",
            text: "With two, the edition of 2023 adds a third colour that belongs to nobody. It can take a majority away from you, but never scores. The rules of 1996 don’t have it.",
          },
          "Jamaica",
        ],
      },
      {
        heading: "Someone plays more than one character or piece",
        games: [
          "Descent: Journeys in the Dark",
          "Mind MGMT: The Psychic Espionage “Game”",
          "Queendomino",
          "Stockpile",
          "T.I.M.E Stories",
        ],
      },
      { heading: "Part of the game falls away", games: ["Bohnanza", "Dead of Winter: A Crossroads Game"] },
      { heading: "It can be over sooner", games: ["Blood Bowl: Team Manager", "New York Zoo"] },
    ],
  },
  "/players/3-players": {
    players: 3,
    heading: "What changes when three of you play",
    intro:
      "Do you have one of these games, or are you thinking of buying one? Their rules say what changes when three play. We took that from the publishers’ rulebooks, not from BoardGameGeek. These games are here for that change, not because they are good with three. The games voted best with three are in the lists above.",
    groups: [
      {
        heading: "It can be one against two",
        games: [
          {
            name: "Agent Avenue",
            text: "With three, it’s two against one. The two partners share a figure, but may not show or describe their cards to each other.",
          },
          "Decrypto",
          {
            name: "Innovation",
            text: "With three, the fourth edition also lets you play two against one. Its rulebook suggests that for teaching new players.",
          },
          "Neuroshima Hex! 3.0",
          "Unmatched: Battle of Legends, Volume One",
          "War of the Ring: Second Edition",
        ],
      },
      {
        heading: "Double duty for some or all of you",
        games: [
          {
            name: "Colt Express",
            text: "With three, the rules since 2016 let you choose to run two bandits each. With two, you always do.",
          },
          {
            name: "Just One",
            text: "With three, two of you write clues in each round, and each of them writes two.",
          },
          {
            name: "Mind MGMT: The Psychic Espionage “Game”",
            text: "With three, one of you hides, and each of the other two moves two agents.",
          },
          {
            name: "Mysterium",
            text: "With three, one of you is the ghost, and each of the other two plays two psychics.",
          },
        ],
      },
      {
        heading: "A robot joins in",
        games: [
          {
            name: "Challengers!",
            text: "With three, as with five or seven, a robot with its own deck stands in for the missing opponent.",
          },
        ],
      },
    ],
  },
  "/players/4-players": {
    players: 4,
    heading: "What changes when four of you play",
    intro:
      "Do you have one of these games, or are you thinking of buying one? Their rules say what changes when four play. We took that from the publishers’ rulebooks, not from BoardGameGeek. These games are here for that change, not because they are good with four. The games voted best with four are in the list above.",
    groups: [
      {
        heading: "You play two against two",
        games: [
          {
            name: "Agent Avenue",
            text: "With four, you play in two teams of two. Partners share a figure, but may not show or describe their cards to each other.",
          },
          "Unmatched: Battle of Legends, Volume One",
          {
            name: "War Chest",
            text: "With four, you play in two teams of two. Whatever partners tell each other, the other team may hear.",
          },
          "War of the Ring: Second Edition",
          {
            name: "Zenith",
            text: "With four, you play in two teams of two. Partners share their money. They may talk about their cards in front of the other team, but never show them to each other.",
          },
        ],
      },
      {
        heading: "You can choose to play in pairs",
        games: [
          {
            name: "Innovation",
            text: "With four, you can play as two teams of two. That makes for a steadier game, says the rulebook.",
          },
          "Neuroshima Hex! 3.0",
          {
            name: "Nexus Ops",
            text: "With four, you can play as two teams of two. The first team to reach twenty points together wins.",
          },
          "Wandering Towers",
        ],
      },
      {
        heading: "A special rule applies",
        games: [
          {
            name: "Eclipse: Second Dawn for the Galaxy",
            text: "From four players on, two of you whose territories connect can make a pact. Both then produce more and gain points. With two or three, there are no pacts.",
          },
          {
            name: "Just One",
            text: "With four, everyone who writes clues writes two by the newest rules, and one by the rules of 2018.",
          },
          {
            name: "Paleo",
            text: "With four, two of you should lead one group of people together in your first game, instead of one each. The rulebook advises four groups only once most of you know the game.",
          },
        ],
      },
    ],
  },
  "/players/5-players": {
    players: 5,
    heading: "What changes when five of you play",
    intro:
      "Do you have one of these games, or are you thinking of buying one? Their rules say what changes when five play. We took that from the publishers’ rulebooks, not from BoardGameGeek. These games are here for that change, not because they are good with five. The games voted best with five are in the lists above.",
    groups: [
      {
        heading: "The rulebook advises against five for a first game",
        games: ["Caylus 1303", "Le Havre", "Lewis & Clark"],
      },
      {
        heading: "The sides work differently",
        games: [
          "Decrypto",
          {
            name: "Feed the Kraken",
            text: "With five, there are one or two pirates, and at the start only the pirates know how many.",
          },
          {
            name: "Mind MGMT: The Psychic Espionage “Game”",
            text: "With five, one of you hides, and each of the others has one agent to move.",
          },
          {
            name: "Secret Hitler",
            text: "With five, Hitler knows from the start who the other fascist is. With seven or more, Hitler has to find out.",
          },
        ],
      },
      {
        heading: "The game adds something",
        games: [
          "Challengers!",
          {
            name: "Eclipse: Second Dawn for the Galaxy",
            text: "With five, neighbours can make a pact that gives both of them resources and points. With two or three, there are no pacts.",
          },
          "Not Alone: Remastered Edition",
        ],
      },
    ],
  },
};

/** Where the finder says that its facts are for one edition: people here may own another. */
const EDITIONS: Record<string, string> = {
  Bohnanza: "25th anniversary edition",
  "Descent: Journeys in the Dark": "second edition",
  "Neuroshima Hex! 3.0": "rules of edition 4.0",
};

export interface RuledGame {
  name: string;
  /** Which edition the rules are for, where that matters. */
  edition?: string;
  /** What the rules say. */
  text: string;
  /** Where its name leads. */
  page: { url: string; text: string; language: string | null };
  /** Where the rule stands. */
  source: { url: string; text: string };
}

export interface RulesPart {
  players: number;
  heading: string;
  intro: string;
  groups: { heading: string; games: RuledGame[] }[];
}

/** The heading of the part, for a link to it, or undefined if this page has none. */
export function numberRulesHeading(path: string): string | undefined {
  return NUMBER_RULES[path]?.heading;
}

/** The pages that have this part. */
export const NUMBER_RULES_PATHS = Object.keys(NUMBER_RULES);

function ruledGame(entry: Entry, players: number, games: FinderGame[]): RuledGame {
  const { name, text } = typeof entry === "string" ? { name: entry, text: undefined } : entry;
  const game = games.find((other) => other.name === name);
  const note = game?.tableNotes?.find((other) => other.players.includes(players));
  const page = game && gamePage(game);
  // Stops the build: the live site then stays as it was
  if (!game?.rulebook || !page || !(text || note)) {
    throw new Error(`number-rules.ts: the finder has no rulebook or no note on ${players} players for ${name}.`);
  }
  const language = pageLanguage(game.rulebook);
  return {
    name,
    edition: EDITIONS[name],
    text: text ?? noteText(note!, game, players),
    page,
    source: { url: game.rulebook, text: language ? `Rulebook in ${language}` : "Rulebook" },
  };
}

export function numberRules(path: string, games: FinderGame[]): RulesPart {
  const { players, heading, intro, groups } = NUMBER_RULES[path];
  return {
    players,
    heading,
    intro,
    groups: groups.map((group) => ({
      heading: group.heading,
      games: group.games.map((entry) => ruledGame(entry, players, games)),
    })),
  };
}
