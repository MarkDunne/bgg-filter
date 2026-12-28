/**
 * Three games that someone sends to their group: the message, the address and what the page at that
 * address shows. The address names the games, so the page and the message always agree, whatever the
 * finder would pick by then. The group answers in its own chat, and nothing is stored.
 */
import {
  answersFromAddress,
  answersText,
  answersToAddress,
  match,
  type Answers,
  type FinderGame,
  type Match,
} from "./evening-finder.ts";
import { SENT_GAMES_PATH } from "./site.ts";
import { slugify } from "./slugify.ts";

export interface SentGame {
  /** The number in the message, from 1. The group answers with it, so it stays with its game. */
  number: number;
  match: Match;
}

export interface SentGames {
  answers: Answers;
  games: SentGame[];
}

/** The part of the address after the "?", without its mark for our visitor records. */
export function sentQuery(answers: Answers, names: string[]): string {
  // The games are given, so which surprise they came from no longer matters
  const params = new URLSearchParams(answersToAddress({ ...answers, draw: undefined }));
  params.set("games", names.map(slugify).join("."));
  return params.toString();
}

/** Reads an address. Leaves out games that we don't have, or that this many people can't play. */
export function readSentGames(search: string, allGames: FinderGame[]): SentGames {
  const answers = answersFromAddress(search);
  const slugs = (new URLSearchParams(search).get("games") ?? "").split(".").slice(0, 3);
  const games = [...new Set(slugs)].flatMap((slug, index) => {
    const game = allGames.find(({ name }) => slugify(name) === slug);
    const found = game && match(game, answers);
    return found ? [{ number: index + 1, match: found }] : [];
  });
  return { answers, games };
}

/** "Azul, Cascadia or Splendor?" */
export function sentTitle(names: string[]): string {
  const last = names.at(-1);
  return `${names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${last}` : last}?`;
}

/** The table in words, for "Picked for …". */
export function sentTable(answers: Answers): string {
  return answersText({ ...answers, evening: answers.evening === "any" ? undefined : answers.evening });
}

/** `utm_source` makes PostHog, and our weekly count, see who came through such a message. */
export function sentAddress(origin: string, answers: Answers, names: string[]): string {
  return `${origin}${SENT_GAMES_PATH}?${sentQuery(answers, names)}&utm_source=friend`;
}

export function sentMessage(origin: string, answers: Answers, names: string[]): string {
  return [
    "Which game should we play?",
    ...names.map((name, index) => `${index + 1}. ${name}`),
    "",
    "Reply with a number. What each one is like:",
    sentAddress(origin, answers, names),
  ].join("\n");
}
