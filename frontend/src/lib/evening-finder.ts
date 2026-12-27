/**
 * Picks games for one table: who is there, how long they have and what kind of
 * evening they want. It runs only on data/finder-games.json, the facts that this
 * site collected itself. See "The evening finder" in the README.
 */

export type Evening = "together" | "party" | "puzzle" | "build" | "clash";

export interface FinderGame {
  name: string;
  publisher: string;
  line: string;
  minPlayers: number;
  maxPlayers: number;
  /** The publisher says "or more" after the highest number. */
  orMore: boolean;
  /** Numbers inside that range that it can't be played with: 3, for a game for two or four. */
  exceptPlayers?: number[];
  minMinutes: number | null;
  maxMinutes: number | null;
  /** Set instead of the two above when the publisher gives a time for each player. */
  minutesEach: number | null;
  age: number | null;
  /** Words in the English rulebook. */
  ruleWords: number | null;
  /** Best match first. */
  evenings: Evening[];
  tags: string[];
  awards: { name: string; year: number; result: "winner" | "nominated" | "recommended" }[];
  /** For a game that is used up once played or solved: a sentence that says so. */
  playedOnce?: string;
  note: string | null;
  sources: string[];
  rulebook: string | null;
}

export const EVENINGS: Record<Evening, { label: string; phrase: string }> = {
  party: { label: "Laugh a lot", phrase: "a game for laughs" },
  together: { label: "Work together", phrase: "a game you win or lose together" },
  puzzle: { label: "Quiet puzzle", phrase: "a quiet puzzle" },
  build: { label: "Build something", phrase: "a game of building something up" },
  clash: { label: "Beat each other", phrase: "a contest" },
};

export type QuestionId = "players" | "time" | "evening" | "youngest" | "rules";
export type Answers = Partial<Record<QuestionId, string>>;

interface Question {
  id: QuestionId;
  text: string;
  options: { value: string; label: string }[];
}

export const MAIN_QUESTIONS: Question[] = [
  {
    id: "players",
    text: "How many are playing?",
    options: Array.from({ length: 10 }, (_, i) => ({
      value: String(i + 1),
      label: i === 9 ? "10+" : String(i + 1),
    })),
  },
  {
    id: "time",
    text: "How long have you got?",
    options: [
      { value: "20", label: "20 min" },
      { value: "45", label: "45 min" },
      { value: "60", label: "1 hour" },
      { value: "120", label: "2 hours" },
      { value: "evening", label: "All evening" },
    ],
  },
  {
    id: "evening",
    text: "What kind of evening?",
    options: [
      ...Object.entries(EVENINGS).map(([value, { label }]) => ({ value, label })),
      { value: "any", label: "Surprise me" },
    ],
  },
];

export const EXTRA_QUESTIONS: Question[] = [
  {
    id: "youngest",
    text: "How old is the youngest?",
    options: [
      { value: "6", label: "6" },
      { value: "8", label: "8" },
      { value: "10", label: "10" },
      { value: "12", label: "12" },
      { value: "adult", label: "All adults" },
    ],
  },
  {
    id: "rules",
    text: "How long will you read rules for?",
    options: [
      { value: "5", label: "5 min" },
      { value: "10", label: "10 min" },
      { value: "any", label: "Any length" },
    ],
  },
];

const QUESTIONS = [...MAIN_QUESTIONS, ...EXTRA_QUESTIONS];

/** Reads answers from an address, ignoring anything that isn't one of the options. */
export function answersFromAddress(search: string): Answers {
  const params = new URLSearchParams(search);
  const answers: Answers = {};
  for (const { id, options } of QUESTIONS) {
    const value = params.get(id);
    if (options.some((option) => option.value === value)) answers[id] = value!;
  }
  return answers;
}

/** The answers as an address: "?players=4&time=60", or "" when there are none. */
export function answersToAddress(answers: Answers): string {
  const params = new URLSearchParams();
  for (const { id } of QUESTIONS) {
    const value = answers[id];
    if (value) params.set(id, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

// ---------------------------------------------------------------- Facts as text

/** How each answer about time reads inside a sentence. */
const YOUR_TIME: Record<string, string> = {
  "20": "20 minutes",
  "45": "45 minutes",
  "60": "hour",
  "120": "two hours",
};

/** The average for adults reading non-fiction in English: https://doi.org/10.1016/j.jml.2019.104047 */
const READING_WORDS_PER_MINUTE = 238;

/**
 * Minutes of reading up to which rules are short, medium and long. The first two each hold a third
 * of the games whose rulebooks we counted, and match the answers to the question about rules.
 */
const SHORT_RULES = 5;
const MEDIUM_RULES = 10;
const LONG_RULES = 20;

function span(low: number, high: number): string {
  return low === high ? String(low) : `${low}–${high}`;
}

function minutesText(low: number, high: number): string {
  return low >= 120 && low % 60 === 0 && high % 60 === 0
    ? `${span(low / 60, high / 60)} hours`
    : `${span(low, high)} min`;
}

export function playersText(game: FinderGame): string {
  if (game.exceptPlayers) {
    const counts = [];
    for (let n = game.minPlayers; n <= game.maxPlayers; n++) {
      if (!game.exceptPlayers.includes(n)) counts.push(n);
    }
    return `${counts.join(" or ")} players`;
  }
  const range = `${span(game.minPlayers, game.maxPlayers)}${game.orMore ? "+" : ""}`;
  return `${range} ${range === "1" ? "player" : "players"}`;
}

export function timeText(game: FinderGame): string {
  if (game.minutesEach !== null) return `${game.minutesEach} min per player`;
  if (game.minMinutes === null || game.maxMinutes === null) return "time not known";
  return minutesText(game.minMinutes, game.maxMinutes);
}

export function ageText(game: FinderGame): string {
  return game.age === null ? "age not known" : `age ${game.age}+`;
}

function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / READING_WORDS_PER_MINUTE));
}

export function rulesText(game: FinderGame): string {
  if (game.ruleWords === null) return "length not known";
  // Counts from scanned rulebooks are a few percent out, so none is shown as exact.
  const words = Math.max(100, Math.round(game.ruleWords / 100) * 100);
  return `about ${words.toLocaleString("en-GB")} words, ${readingMinutes(game.ruleWords)} min to read`;
}

export function awardText({ name, year, result }: FinderGame["awards"][number]): string {
  if (result === "winner") return `Won the ${name} in ${year}`;
  if (result === "nominated") return `Nominated for the ${name} in ${year}`;
  return `On the recommended list of the ${name} in ${year}`;
}

// ---------------------------------------------------------------- Matching

export interface Match {
  game: FinderGame;
  /** The kind of evening it stands for here: the one asked for, if it suits that. */
  evening: Evening;
  /** Why it suits this table, as full sentences. */
  reasons: string[];
  /** What the visitor asked for and this game doesn't give. */
  misses: string[];
  /** What the visitor asked about and we don't know. */
  unknowns: string[];
  /** The questions behind the misses. */
  missedOn: QuestionId[];
  /** How far off it is. 0 when it has no misses. */
  distance: number;
  score: number;
}

export interface Results {
  /** Always three: the ones that fit, then the nearest. */
  picks: Match[];
  /** Everything below leaves out the picks. */
  fits: Match[];
  unsure: Match[];
  close: Match[];
  /** How many fit in full, picks included. */
  fitCount: number;
}

const CLOSE_ENOUGH = 3;
const CLOSE_SHOWN = 9;

const AWARD_RANK = ["Spiel des", "Kennerspiel", "Kinderspiel", "As d'Or", "American", "Mensa"];

function awardPoints({ name, result }: FinderGame["awards"][number]): number {
  // Mensa names five games a year and the American jury up to twelve, so theirs say less.
  if (name.startsWith("Mensa")) return 1.5;
  if (name.startsWith("American")) return result === "winner" ? 2.5 : 1.2;
  return { winner: 3, nominated: 2, recommended: 1.5 }[result];
}

function bestAwardFirst(game: FinderGame) {
  const rank = (name: string) => AWARD_RANK.findIndex((start) => name.startsWith(start));
  return [...game.awards].sort(
    (a, b) => awardPoints(b) - awardPoints(a) || rank(a.name) - rank(b.name)
  );
}

function duration(game: FinderGame, players: number | null): [number, number] | null {
  if (game.minutesEach !== null) {
    return [
      game.minutesEach * (players ?? game.minPlayers),
      game.minutesEach * (players ?? game.maxPlayers),
    ];
  }
  if (game.minMinutes === null || game.maxMinutes === null) return null;
  return [game.minMinutes, game.maxMinutes];
}

/** Whether a game makes something of the time: a 15-minute game is a poor answer to a long evening. */
function timePoints(minutes: number, limit: number, playsAgain: boolean): number {
  if (limit >= 120) {
    if (minutes >= 90) return 2;
    if (minutes >= 60) return 1;
    if (playsAgain) return minutes >= 30 ? 0.5 : 0;
    if (minutes >= 45) return -0.5;
    return minutes >= 30 ? -2 : -3.5;
  }
  const used = minutes / limit;
  if (used >= 0.6) return 2;
  if (used >= 0.4) return 1.2;
  if (used >= 0.3 || playsAgain) return 0.3;
  return -1;
}

function tableReason(game: FinderGame, players: number | null): string {
  const { minPlayers: min, maxPlayers: max, orMore } = game;
  if (players === null) return `For ${playersText(game)}.`;
  if (min === max && !orMore) {
    return max === 1 ? "Made for playing alone." : `Made for exactly ${max === 2 ? "two" : max}.`;
  }
  if (players > max) return `The publisher says ${max} or more players.`;
  if (players === 1) return "Can be played alone.";
  if (players === 10) return `Plays up to ${max}.`;
  if (game.exceptPlayers) return `For ${playersText(game)}.`;
  if (players === max) return `Plays up to ${max}, so nobody sits out.`;
  if (max - players === 1) return `Plays up to ${max}, so there's room for one more.`;
  return `Plays ${min} to ${max}.`;
}

function timeReason([low, high]: [number, number], limit: number, yourTime: string): string {
  const length = minutesText(low, high);
  if (limit === Infinity) {
    if (low >= 90) return `Fills an evening: ${length}.`;
    return high <= 45 ? `${length} a game, so play a few.` : `Takes ${length}.`;
  }
  const rounds = Math.floor(limit / high);
  if (rounds === 1) return `Takes ${length}, so it fits in your ${yourTime}.`;
  return `${length} a game, so there's time for ${rounds === 2 ? "two" : "a few"}.`;
}

function match(game: FinderGame, answers: Answers): Match | null {
  const reasons: string[] = [];
  const misses: string[] = [];
  const missedOn: QuestionId[] = [];
  const unknowns: string[] = [];
  let distance = 0;
  let score = 0;

  // Players. The only answer that is never bent: every number has games of its own.
  const players = answers.players ? Number(answers.players) : null;
  if (players !== null) {
    if (players < game.minPlayers) return null;
    if (players > game.maxPlayers && !game.orMore) return null;
    if (game.exceptPlayers?.includes(players)) return null;
    if (players > game.maxPlayers) score -= 1;
    if (players <= 2 && game.maxPlayers === players) score += 1.5;
    if (players < 4 && game.tags.includes("teams")) score -= 2;
    if (players === 1 && game.evenings[0] === "clash") score -= 0.5;
    // Four people at a game for up to twelve are at its edge, not in its middle.
    const spare = game.maxPlayers - players;
    if (players > 1 && spare > 2) score -= Math.min((spare - 2) * 0.3, 1.2);
  }
  reasons.push(tableReason(game, players));

  // Time
  const limit = answers.time === "evening" ? Infinity : Number(answers.time ?? Infinity);
  if (answers.time) {
    const length = duration(game, players);
    if (!length) {
      unknowns.push("We don't know how long it takes.");
    } else {
      const [low, high] = length;
      const yourTime = YOUR_TIME[answers.time];
      if (high <= limit) {
        reasons.push(timeReason(length, limit, yourTime));
      } else if (low <= limit) {
        misses.push(`It can run past your ${yourTime}: ${minutesText(low, high)}.`);
        missedOn.push("time");
        distance += 1 + (high / limit - 1) / 2;
      } else {
        misses.push(`It takes ${minutesText(low, high)}, longer than your ${yourTime}.`);
        missedOn.push("time");
        distance += 1 + (high / limit - 1) * 1.2;
      }
      // A larger group, or one that came to laugh, plays a short party game again and again.
      const playsAgain =
        game.evenings.includes("party") &&
        (answers.evening === "party" || (players !== null && players >= 5));
      score += timePoints(high, limit, playsAgain);
    }
  }

  // Kind of evening
  const evening = answers.evening as Evening | "any" | undefined;
  if (evening && evening !== "any") {
    if (game.evenings.includes(evening)) {
      if (game.evenings[0] === evening) score += 0.5;
    } else {
      misses.push(`It's more ${EVENINGS[game.evenings[0]].phrase}.`);
      missedOn.push("evening");
      distance += 2;
    }
  }

  // Youngest player
  const forChildren = game.tags.includes("children");
  const youngest = Number(answers.youngest);
  if (youngest) {
    if (game.age === null) {
      unknowns.push("We don't know the age on the box.");
    } else if (game.age > youngest) {
      misses.push(`The box says age ${game.age} and up.`);
      missedOn.push("youngest");
      distance += 1 + (game.age - youngest) / 2;
    } else {
      reasons.push(`The box says age ${game.age} and up.`);
    }
  }
  if (forChildren) score += youngest && youngest <= 8 ? 1 : -3;

  // Rules
  const reading = game.ruleWords === null ? null : readingMinutes(game.ruleWords);
  const mostReading = Number(answers.rules);
  if (mostReading && reading === null) {
    unknowns.push("We don't know how long its rules are.");
  } else if (mostReading && reading! > mostReading) {
    misses.push(`The rules are longer: ${rulesText(game)}.`);
    missedOn.push("rules");
    distance += 1 + (reading! / mostReading - 1) / 2;
  } else if (reading !== null && reading <= SHORT_RULES) {
    reasons.push(`Short rules: ${rulesText(game)}.`);
  } else if (mostReading) {
    reasons.push(`Rules within your ${mostReading} minutes: ${rulesText(game)}.`);
  }
  if (reading !== null) {
    score += reading <= SHORT_RULES ? 0.5 : reading <= MEDIUM_RULES ? 0.3 : 0;
    if (reading > LONG_RULES && limit <= 60) score -= 0.7;
  }

  // Awards: the only sign of quality in these facts
  const awards = bestAwardFirst(game);
  if (awards.length > 0) {
    reasons.push(`${awardText(awards[0])}.`);
    score += awardPoints(awards[0]) + 0.4 * Math.min(awards.length - 1, 2);
  }
  if (game.playedOnce) score -= 1.5;

  // Not knowing something is a further step away once a game already misses something else.
  if (misses.length > 0) distance += unknowns.length;

  const suited = game.evenings.find((kind) => kind === evening) ?? game.evenings[0];
  if (misses.length > 0 && suited === evening) {
    reasons.unshift(`It's ${EVENINGS[suited].phrase}, as you asked.`);
  }
  return { game, evening: suited, reasons, misses, unknowns, missedOn, distance, score };
}

/** "Codenames" and "Codenames: Duet" are one family, and so are "Splendor" and "Splendor Duel". */
function sameFamily(a: FinderGame, b: FinderGame): boolean {
  const words = (name: string) =>
    name.split(":")[0].replace(/^The /, "").replace(/[^\p{L}\d ]/gu, "").toLowerCase() + " ";
  const [first, second] = [words(a.name), words(b.name)];
  return first.startsWith(second) || second.startsWith(first);
}

/**
 * Lowers a game's chance when it is much like one already picked, so that three picks are a real
 * choice. When nothing fits, that means one pick that keeps the time and one that keeps the mood.
 */
function likeness({ game, missedOn }: Match, picked: Match[]): number {
  return picked.reduce((total, other) => {
    if (sameFamily(game, other.game)) return total + 100;
    const sharedTags = game.tags.filter((tag) => other.game.tags.includes(tag)).length;
    const sameEvening = game.evenings[0] === other.game.evenings[0];
    const sameMiss = missedOn.length > 0 && missedOn.join() === other.missedOn.join();
    return total + (sameEvening ? 2 : 0) + sharedTags * 0.7 + (sameMiss ? 4 : 0);
  }, 0);
}

export function findGames(games: FinderGame[], answers: Answers): Results {
  const matches = games
    .map((game) => match(game, answers))
    .filter((found) => found !== null)
    .sort((a, b) => b.score - a.score || a.game.name.localeCompare(b.game.name, "en"));

  const fits = matches.filter((m) => m.misses.length === 0 && m.unknowns.length === 0);
  const unsure = matches.filter((m) => m.misses.length === 0 && m.unknowns.length > 0);
  const missing = matches
    .filter((m) => m.misses.length > 0)
    .sort((a, b) => a.distance - b.distance || b.score - a.score);

  const picks: Match[] = [];
  for (const pool of [fits, unsure, missing]) {
    while (picks.length < 3) {
      const worth = (m: Match) => m.score - likeness(m, picks) - m.distance * 3;
      const left = pool.filter((m) => !picks.includes(m));
      if (left.length === 0) break;
      picks.push(left.reduce((best, m) => (worth(m) > worth(best) ? m : best)));
    }
  }

  const notPicked = (m: Match) => !picks.includes(m);
  return {
    picks,
    fits: fits.filter(notPicked),
    unsure: unsure.filter(notPicked),
    close: missing.filter((m) => notPicked(m) && m.distance <= CLOSE_ENOUGH).slice(0, CLOSE_SHOWN),
    fitCount: fits.length,
  };
}
