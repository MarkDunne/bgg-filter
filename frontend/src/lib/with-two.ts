/**
 * What the rules change when only two play, for the page about two players. It runs only on
 * data/finder-games.json, like own-lists.ts, so nothing here may import BoardGameGeek's data.
 *
 * The sentences are the finder's own `tableNotes`: correct them there. Add a game only if its note
 * states what its rules say, and not how good it is with two. Notes such as "With two, there are
 * fewer pots to envy" are our judgement. The rulebook beside a game has to hold that rule.
 */
import { gamePage, noteText, pageLanguage, type FinderGame } from "./evening-finder.ts";

export const WITH_TWO_PATH = "/players/2-players";

export const WITH_TWO_HEADING = "What changes when only two of you play";

/** By what happens, since that is what people can choose by. */
const GROUPS: { heading: string; names: string[] }[] = [
  {
    heading: "The game adds a rival",
    names: ["Acquire", "El Grande", "Jamaica"],
  },
  {
    heading: "Someone plays more than one character or piece",
    names: [
      "Descent: Journeys in the Dark",
      "Mind MGMT: The Psychic Espionage “Game”",
      "Queendomino",
      "Stockpile",
      "T.I.M.E Stories",
    ],
  },
  {
    heading: "Part of the game falls away",
    names: ["Bohnanza", "Dead of Winter: A Crossroads Game"],
  },
  {
    heading: "It can be over sooner",
    names: ["Blood Bowl: Team Manager", "New York Zoo"],
  },
];

/** Where the finder says that its facts are for one edition: people here may own another. */
const EDITIONS: Record<string, string> = {
  Bohnanza: "25th anniversary edition",
  "Descent: Journeys in the Dark": "second edition",
};

export interface WithTwo {
  name: string;
  /** Which edition the rules are for, where that matters. */
  edition?: string;
  /** What the rules change. */
  text: string;
  /** Where its name leads. */
  page: { url: string; text: string; language: string | null };
  /** Where the rule stands. */
  source: { url: string; text: string };
}

function withTwo(name: string, games: FinderGame[]): WithTwo {
  const game = games.find((other) => other.name === name);
  const note = game?.tableNotes?.find(({ players }) => players.includes(2));
  const page = game && gamePage(game);
  // Stops the build: the live site then stays as it was
  if (!game?.rulebook || !note || !page) {
    throw new Error(`with-two.ts: the finder has no rulebook or no note on two players for ${name}.`);
  }
  const language = pageLanguage(game.rulebook);
  return {
    name,
    edition: EDITIONS[name],
    text: noteText(note, game, 2),
    page,
    source: { url: game.rulebook, text: language ? `Rulebook in ${language}` : "Rulebook" },
  };
}

export function whatChangesWithTwo(games: FinderGame[]): { heading: string; games: WithTwo[] }[] {
  return GROUPS.map(({ heading, names }) => ({
    heading,
    games: names.map((name) => withTwo(name, games)),
  }));
}
