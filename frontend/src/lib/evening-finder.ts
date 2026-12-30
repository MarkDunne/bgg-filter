/**
 * Picks games for one table: who is there, how long they have and what kind of
 * evening they want. It runs only on data/finder-games.json, the facts that this
 * site collected itself. See "The evening finder" in the README.
 */

export type Evening = "together" | "party" | "puzzle" | "build" | "clash";

/** How much there is to learn and to plan. Our own judgement, not anybody's score. */
export type Depth = "easy" | "medium" | "deep";

/** What a number of players does to a game, such as a bluffing game that is thin with two. */
export interface TableNote {
  players: number[];
  /**
   * From 1 or so, at its best, to -3. It is added to the game's score. Below 0, the page shows the
   * note as a warning. From -1.5 down, the game doesn't fit this number at all.
   */
  fit: number;
  /** A full sentence. "{n}" stands for the number, as a word. */
  text: string;
}

export interface FinderGame {
  name: string;
  publisher: string;
  /** What you do in it. In the browser, this and `why` come later: read them with `useGameText`. */
  line: string;
  /** Why it suits the people that it suits. */
  why: string;
  minPlayers: number;
  maxPlayers: number;
  /** The publisher says "or more" after the highest number. */
  orMore: boolean;
  /** Numbers inside that range that it can't be played with: 3, for a game for two or four. */
  exceptPlayers?: number[];
  tableNotes?: TableNote[];
  minMinutes: number | null;
  maxMinutes: number | null;
  /** Set instead of the two above when the publisher gives a time for each player. */
  minutesEach: number | null;
  age: number | null;
  /** Words in the English rulebook. */
  ruleWords: number | null;
  /** Best match first, as in `evenings`. */
  depths: Depth[];
  evenings: Evening[];
  tags: string[];
  /** Those of its tags that the page shows, but that don't count when the finder keeps games that are alike apart. */
  shownOnly?: string[];
  awards: { name: string; year: number; result: "winner" | "nominated" | "recommended" }[];
  /** For a game that is used up once played or solved: a sentence that says so. */
  playedOnce?: string;
  /** Our own judgement, for a game whose subject isn't for children, whatever age the box gives or doesn't. */
  notForChildren?: true;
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

export const DEPTHS: Record<Depth, { label: string; phrase: string }> = {
  easy: { label: "Easy to learn", phrase: "easy to learn" },
  medium: { label: "Some thinking", phrase: "some thinking" },
  deep: { label: "The deeper the better", phrase: "deep" },
};

export type QuestionId = "players" | "time" | "evening" | "depth" | "youngest";

export interface Answers extends Partial<Record<QuestionId, string>> {
  /** With "Surprise me": which surprise it is, so that a shared address shows the same games. */
  draw?: number;
}

/** Surprises are numbered from 1 to this. */
export const DRAWS = 999;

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
  {
    id: "depth",
    text: "How deep a game?",
    options: Object.entries(DEPTHS).map(([value, { label }]) => ({ value, label })),
  },
];

/** The finder above a list of games asks three questions, and none that the page has answered. */
export interface ShortFinder {
  heading: string;
  given: Answers;
}

/** The pages for it. Pages about a theme are missing, because the finder can't ask about themes. */
export const SHORT_FINDERS: Record<string, ShortFinder> = {
  "/": { heading: "Get three games for your table", given: {} },
  "/players/solo": { heading: "Get three games to play alone", given: { players: "1" } },
  "/players/2-players": { heading: "Get three games for two", given: { players: "2" } },
  "/players/3-players": { heading: "Get three games for three", given: { players: "3" } },
  "/players/4-players": { heading: "Get three games for four", given: { players: "4" } },
  "/players/5-players": { heading: "Get three games for five", given: { players: "5" } },
  "/players/6-players": { heading: "Get three games for six", given: { players: "6" } },
  "/complexity/light": { heading: "Get three easy games", given: { depth: "easy" } },
  "/complexity/medium-light": { heading: "Get three games that aren’t too deep", given: { depth: "medium" } },
  "/complexity/medium": { heading: "Get three games with some thinking", given: { depth: "medium" } },
  "/complexity/heavy": { heading: "Get three deep games", given: { depth: "deep" } },
  "/mechanic/cooperative-game": { heading: "Get three games to win together", given: { evening: "together" } },
  "/mechanic/solo-solitaire-game": { heading: "Get three games to play alone", given: { players: "1" } },
};

const SHORT_ORDER: QuestionId[] = ["players", "time", "depth", "evening"];

export function shortQuestions({ given }: ShortFinder): Question[] {
  return SHORT_ORDER.filter((id) => !given[id])
    .slice(0, 3)
    .map((id) => MAIN_QUESTIONS.find((question) => question.id === id)!);
}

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
];

export const QUESTIONS = [...MAIN_QUESTIONS, ...EXTRA_QUESTIONS];

/** Reads answers from an address, ignoring anything that isn't one of the options. */
export function answersFromAddress(search: string): Answers {
  const params = new URLSearchParams(search);
  const answers: Answers = {};
  for (const { id, options } of QUESTIONS) {
    const value = params.get(id);
    if (options.some((option) => option.value === value)) answers[id] = value!;
  }
  const draw = Number(params.get("draw"));
  if (answers.evening === "any" && Number.isInteger(draw) && draw >= 1 && draw <= DRAWS) {
    answers.draw = draw;
  }
  return answers;
}

export function countAnswers(answers: Answers): number {
  return QUESTIONS.filter(({ id }) => answers[id]).length;
}

/** The answers as an address: "?players=4&time=60", or "" when there are none. */
export function answersToAddress(answers: Answers): string {
  const params = new URLSearchParams();
  for (const { id } of QUESTIONS) {
    const value = answers[id];
    if (value) params.set(id, value);
  }
  if (answers.draw) params.set("draw", String(answers.draw));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The answers in words: "2 players · 2 hours · The deeper the better". */
export function answersText(answers: Answers): string {
  return QUESTIONS.flatMap(({ id, options }) => {
    const option = options.find(({ value }) => value === answers[id]);
    if (!option) return [];
    if (id === "players") return `${option.label} ${option.value === "1" ? "player" : "players"}`;
    if (id === "youngest" && option.value !== "adult") return `Youngest is ${option.label}`;
    return option.label;
  }).join(" · ");
}

// ---------------------------------------------------------------- Games put aside

/** A game that the visitor took out of the finder: they have it, or they don't want it. */
export interface PutAside {
  name: string;
  why: "have" | "no";
}

/** Reads a saved list. Whatever isn't one of ours is dropped, since visitors can change it. */
export function parsePutAside(text: string): PutAside[] {
  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(saved)) return [];
  const names = new Set<string>();
  return saved
    .filter((item) => typeof item?.name === "string" && (item.why === "have" || item.why === "no"))
    .filter(({ name }) => !names.has(name) && names.add(name))
    .map(({ name, why }) => ({ name, why }));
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

/** Rules that take no longer than this don't get in the way of an evening. */
const SHORT_RULES = 5;

function span(low: number, high: number): string {
  return low === high ? String(low) : `${low}–${high}`;
}

function minutesText(low: number, high: number): string {
  return low >= 120 && low % 60 === 0 && high % 60 === 0
    ? `${span(low / 60, high / 60)} hours`
    : `${span(low, high)} min`;
}

/** "2–4 players", "2+ players", or "1–4 or 6 players" for a game that can't be played with five. */
export function playersText(game: FinderGame): string {
  const spans: [low: number, high: number][] = [];
  for (let n = game.minPlayers; n <= game.maxPlayers; n++) {
    if (game.exceptPlayers?.includes(n)) continue;
    const last = spans.at(-1);
    if (last?.[1] === n - 1) last[1] = n;
    else spans.push([n, n]);
  }
  const range = `${spans.map(([low, high]) => span(low, high)).join(" or ")}${game.orMore ? "+" : ""}`;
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

/**
 * A game of two depths stands between them, and suits whoever asks for either. Beside "Some thinking",
 * "fairly easy" and "fairly deep" both read as if we hadn't listened, so then it gets the word that was
 * asked for. "Easy to learn" and "deep" would say too much about it, so those answers change nothing.
 */
export function depthText({ depths }: FinderGame, asked?: string): string {
  if (depths.length === 1) return DEPTHS[depths[0]].phrase;
  if (asked === "medium") return DEPTHS.medium.phrase;
  return depths.includes("deep") ? "fairly deep" : "fairly easy";
}

/** What that word leaves out about a game of two depths. The opened card adds it. */
function depthSide({ depths }: FinderGame, asked?: string): string | null {
  if (depths.length === 1 || asked !== "medium") return null;
  return depths.includes("deep") ? "on the deep side" : "on the easy side";
}

export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / READING_WORDS_PER_MINUTE));
}

/** Null where nobody counted. Beside a link to the rulebook, "not known" made readers doubt the card. */
export function rulesText(game: FinderGame): string | null {
  if (game.ruleWords === null) return null;
  // Counts from scanned rulebooks are a few percent out, so none is shown as exact.
  const words = Math.max(100, Math.round(game.ruleWords / 100) * 100);
  return `about ${words.toLocaleString("en-GB")} words, ${readingMinutes(game.ruleWords)} min to read`;
}

const NUMBER_WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten or more"];

/** From this fit down, a game counts as wrong for that number of players. */
const TOO_THIN = -1.5;

function isTooThin(game: FinderGame, players: number): boolean {
  return game.tableNotes?.some((n) => n.players.includes(players) && n.fit <= TOO_THIN) ?? false;
}

/** The last answer means "ten or more", which is wrong beside a game that stops at ten. */
function stopsAtTen(game: FinderGame, players: number | null): boolean {
  return players === LARGEST_TABLE && game.maxPlayers === LARGEST_TABLE && !game.orMore;
}

/** What a note says about this number of players. */
export function noteText({ text }: TableNote, game: FinderGame, players: number): string {
  return text.replace(/\{n\}/g, stopsAtTen(game, players) ? "ten" : NUMBER_WORDS[players]);
}

/** Pages of ours that aren't in English, by what their address holds. A test looks for others. */
const PAGE_LANGUAGES: [language: string, address: RegExp][] = [
  ["Italian", /asmodee\.it\/|production-asmodeeit\/|ghenosgames\.com\/it\/|giochiuniti\.it\//],
  [
    "French",
    /asmodee\.fr\/|production-asmodeefr|iello\.fr\/|supermeeple\.com\/|www\.gigamic\.com\/|origames\.fr\/|pixiegames\.fr\/|tribuo\.fr\/|www\.cocktailgames\.com\/|www\.asmodee\.ca\/product\/|ipa-gameshop\.com\/en\/family-games\/2983-|grrre-games\.com\/|nutspublishing\.com\/|ludonaute\.fr\/(produit|en\/product\/lewis-clark)\//,
  ],
  ["Spanish", /asmodee\.es\/|production-asmodeees\//],
  ["Dutch", /asmodee\.nl\/|999games\.nl\/|whitegoblingames\.com\//],
  [
    "German",
    /heidelbaer\.de\/|abacusspiele\.de\/produkt\/|Tichu_Regel\.pdf|feuerland-spiele\.de\/spiele\/|franjos\.de\/|franjos-shop\.de\/|piatnik\.com\/spiele\/|edition-spielwiese\.de\/|2f-spiele\.de\/|schwerkraft-verlag\.de\/|giant-roc\.com\/|boardgamecircus\.com\/|cdn\.hff\.de\/|haba-play\.com\/de-|www\.amigo-spiele\.de\/|-DE-AmigoRule\.pdf|gamefactory-spiele\.com\/|gamefactory-games\.com\/spielanleitungen\/\w+_de\.pdf|hans-im-glueck\.de\/game\/|_Spielregel\.pdf|spiel-des-jahres\.de\/spiele\//,
  ],
  ["Czech", /mindok\.cz\/|_CC15_5-cz\.pdf|tlamagames\.com\/|albi\.cz\//],
  ["Polish", /sklep\.portalgames\.pl\/|_PL\.pdf|galakta\.pl\/|portalgames\.blob\.core\.windows\.net\/(?!neuroshimahex\/)/],
  ["Russian", /lavkaigr\.ru\//],
  ["Japanese", /hobbyjapan\.games\/|newgamesorder\.jp\//],
  // The jury's English site shows some games' pages in German.
  [
    "German",
    /spiel-des-jahres\.de\/(spiele|en\/games\/(blokus|carcassonne-die-burg|chinatown|einfach-genial|euphrat-tigris))\/|feuerland-spiele\.de\/fileadmin\/game\/Dinosaur_Island\//,
  ],
];

/** The language of a page, or null for English. */
export function pageLanguage(url: string): string | null {
  return PAGE_LANGUAGES.find(([, address]) => address.test(url))?.[0] ?? null;
}

/** The one page that a game's name leads to: a publisher's or distributor's, in English if we have one, or else its rulebook. */
export function gamePage({ sources, rulebook }: FinderGame): { url: string; text: string; language: string | null } | null {
  const url = sources.find((source) => pageLanguage(source) === null) ?? sources[0];
  if (url) {
    const language = pageLanguage(url);
    return { url, text: `View on ${hostText(url)}${language ? `, in ${language}` : ""}`, language };
  }
  return rulebook ? { url: rulebook, text: "View its rulebook", language: pageLanguage(rulebook) } : null;
}

export function hostText(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

/** How a source is named among a game's facts: "asmodee.it (in Italian)". */
export function sourceText(url: string, name = hostText(url)): string {
  const language = pageLanguage(url);
  return language ? `${name} (in ${language})` : name;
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
  /** How deep it is, in a word that fits the answer about depth. */
  depth: string;
  /** "on the deep side", where that word leaves something out. */
  depthSide: string | null;
  /** Said before the game's `why` when it misses something, but not the kind of evening asked for. */
  asAsked: string | null;
  /** What this number of players does to it, if that is worth saying and isn't among the misses. */
  tableNote: { text: string; isWarning: boolean } | null;
  /** Said when the time isn't enough for the game together with learning its rules. */
  firstTime: string | null;
  /** Short facts that the box doesn't show, such as "Time for two games". */
  extras: string[];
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
  /** Three, unless nearly every game was put aside: the ones that fit, then the nearest. */
  picks: Match[];
  /** Everything below leaves out the picks. */
  fits: Match[];
  unsure: Match[];
  close: Match[];
  /** How many fit in full, picks included. */
  fitCount: number;
  /** Games that were put aside and would have fitted in full. */
  asideThatFit: string[];
  /** Whether some picks miss what was asked, and none of our games is near it, not even one put aside. */
  isFarOff: boolean;
  /** How many of the picks the youngest player is old enough for, or 0 when nobody gave an age. */
  suitYoungestCount: number;
}

/** Up to this distance, a game that misses something still counts as near. */
export const CLOSE_ENOUGH = 3;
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

/** The last answer about players stands for this many or more. */
const LARGEST_TABLE = 10;

interface Duration {
  low: number;
  high: number;
  /** How long this table should count on. */
  likely: number;
  /** Whether the number of players is what makes it that long. */
  isFullTable: boolean;
}

/**
 * A box that says "60–240 minutes" means a small table and a full one. So a table counts on the part
 * of that range where its number of players stands among those that the game takes. It never counts on
 * less than the middle, because someone who gets a suggestion has often never played it.
 */
function duration(game: FinderGame, players: number | null): Duration | null {
  const { minutesEach, minPlayers, minMinutes, maxMinutes } = game;
  if (minutesEach !== null && players !== null) {
    const minutes = minutesEach * players;
    return { low: minutes, high: minutes, likely: minutes, isFullTable: false };
  }
  const low = minutesEach !== null ? minutesEach * minPlayers : minMinutes;
  const high = minutesEach !== null ? minutesEach * game.maxPlayers : maxMinutes;
  if (low === null || high === null) return null;
  const largest = Math.min(game.maxPlayers, LARGEST_TABLE);
  const place = players !== null && largest > minPlayers ? (players - minPlayers) / (largest - minPlayers) : 0;
  const part = Math.min(Math.max(place, 0.5), 1);
  return { low, high, likely: low + (high - low) * part, isFullTable: place > 0.5 };
}

/** Whether a game makes something of the time: a 15-minute game is a poor answer to a long evening. */
function timePoints(minutes: number, limit: number, playsAgain: boolean): number {
  if (limit >= 120) {
    if (minutes >= 90) return 2;
    if (minutes >= 60) return 1;
    if (playsAgain) return minutes >= 30 ? 0.5 : 0;
    if (minutes >= 45) return -1.5;
    return minutes >= 30 ? -3 : -4;
  }
  const used = minutes / limit;
  if (used >= 0.6) return 2;
  if (used >= 0.4) return 1.2;
  if (playsAgain) return 1.2;
  return used >= 0.3 ? 0.3 : -1;
}

/** How many games fit in the time, when that is more than one. */
function roundsText(minutes: number, limit: number): string | null {
  if (limit === Infinity) return minutes <= 45 ? "Time for a few games" : null;
  const rounds = Math.floor(limit / minutes);
  if (rounds < 2) return null;
  return `Time for ${rounds === 2 ? "two" : "a few"} games`;
}

/** Someone who gets a suggestion has often never played it, so the rules need time as well. */
function firstTimeText(game: FinderGame, minutes: number, limit: number): string | null {
  if (minutes >= 240) return "New to it? Keep the whole day free.";
  if (game.depths[0] === "deep" && limit !== Infinity) {
    return minutes > limit * 0.6 ? "New to it? A first game takes much longer, with a lot to explain." : null;
  }
  if (game.ruleWords === null) {
    const isTight = game.depths[0] !== "easy" && minutes > limit * 0.75;
    return isTight ? "New to it? Allow some extra time for the rules." : null;
  }
  const reading = readingMinutes(game.ruleWords);
  if (reading <= SHORT_RULES || minutes + reading <= limit) return null;
  return reading < 10
    ? "New to it? Allow a little extra time for the rules."
    : `New to it? Reading the rules takes about ${reading} minutes more.`;
}

/** Kinds of evening that are near each other. None is near to playing on the same side. */
const NEAR_EVENINGS: Record<Evening, Evening[]> = {
  party: ["clash"],
  together: [], // See NOT_TOGETHER
  puzzle: ["build"],
  build: ["puzzle", "clash"],
  clash: ["party", "build"],
};

/** Minutes that a game of this depth surely needs more than. Only for one without a known time, or a deep one. */
const LONGER_THAN: Record<Depth, number> = { easy: 0, medium: 45, deep: 60 };

/** Minutes that most games of this depth need at most, for judging how far off one without a known time is. */
const USUAL_MINUTES: Record<Depth, number> = { easy: 30, medium: 60, deep: 120 };

/*
 * How far off each kind of miss is. Someone who asks for a deep game would sooner play one of another
 * kind than a lighter one, so a step in depth counts for more than a kind of evening that is near.
 */
const DEPTH_STEP = 2.5;
const NEAR_EVENING = 2;
const FAR_EVENING = 3.5;
/** People who want to be on the same side would sooner play a lighter game than fight each other. */
const NOT_TOGETHER = 6;
/**
 * For a box age above the youngest player's, as a share of that player's age. Two years too old is
 * 5 for a child of six and as much as a step in depth, 2.5, for one of twelve.
 */
const TOO_YOUNG = 15;
/**
 * Where we don't know the age on the box, the game ranks as if it said this: the age that boxes of its
 * depth usually give. Between two depths it's the age halfway. A test holds this against the ages we know.
 */
const USUAL_AGE: Record<Depth, number> = { easy: 8, medium: 12, deep: 14 };
/** For a game that is `notForChildren`. */
const GROWN_UP = 17;

function likelyAge(game: FinderGame): number {
  if (game.notForChildren) return Math.max(game.age ?? 0, GROWN_UP);
  return game.age ?? game.depths.reduce((sum, depth) => sum + USUAL_AGE[depth], 0) / game.depths.length;
}

/** For a game that needs twice the time that people have, so that it is never close. */
const TWICE_THE_TIME = 2.2;

/**
 * How many times over a warning about the number of players counts, so that a game without one mostly
 * goes first. Not for one person: there the note mostly says that the game runs the others.
 */
const WARNED = 2;

/** For each person beyond the number that a game was made for, when it already counts as too thin there. */
const ONE_TOO_MANY = 1;

/** From this many people on, a table is a crowd. */
const CROWD = 8;

/** Measured like a depth: half by the kind that is nearest, and half by the one that suits the game best. */
function eveningMiss(game: FinderGame, asked: Evening): number {
  if (asked === "together") return NOT_TOGETHER;
  const steps = game.evenings.map((kind) => NEAR_EVENINGS[asked].includes(kind) ? NEAR_EVENING : FAR_EVENING);
  return (Math.min(...steps) + steps[0]) / 2;
}

const DEPTH_ORDER: Depth[] = ["easy", "medium", "deep"];

function depthMiss(game: FinderGame, asked: Depth): { text: string; distance: number } | null {
  if (game.depths.includes(asked)) return null;
  const steps = game.depths.map((d) => DEPTH_ORDER.indexOf(d) - DEPTH_ORDER.indexOf(asked));
  const nearest = steps.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
  const text =
    nearest < 0
      ? asked === "deep" ? "It isn't as deep as you asked for." : "It's lighter than you asked for."
      : asked === "easy" ? "There's more to learn than you asked for." : "It goes deeper than you asked for.";
  // A game that is mostly medium is nearer to deep than one that is mostly easy and only partly medium.
  return { text, distance: (DEPTH_STEP * (Math.abs(nearest) + Math.abs(steps[0]))) / 2 };
}

/** Points for a game's depth when nobody asked about it. */
function depthPoints(game: FinderGame, answers: Answers, limit: number): number {
  const [depth] = game.depths;
  const youngest = Number(answers.youngest);
  if (youngest && youngest <= 10 && depth !== "easy") return depth === "deep" ? -2 : -0.5;
  if (answers.time && limit >= 120) return depth === "easy" ? -0.7 : 0.3;
  if (depth !== "deep") return 0;
  return limit <= 60 ? -3 : -1;
}

/** From 0 to 1: always the same for the same game and surprise. */
function chance(name: string, draw: number): number {
  let hash = 2166136261;
  for (const char of `${draw} ${name}`) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  }
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32;
}

/** How far luck can lift a game when someone asks for a surprise. An award is worth up to 1.9. */
const SURPRISE = 5;

/** What a game is to a table. Null when its number of players rules it out. */
export function match(game: FinderGame, answers: Answers): Match | null {
  const extras: string[] = [];
  const misses: string[] = [];
  const missedOn: QuestionId[] = [];
  const unknowns: string[] = [];
  let firstTime: string | null = null;
  let distance = 0;
  let score = 0;

  // Players. A number that the publisher rules out is never bent: each has games of its own.
  const players = answers.players ? Number(answers.players) : null;
  const note = game.tableNotes?.find((n) => players !== null && n.players.includes(players));
  if (players !== null) {
    if (players < game.minPlayers) return null;
    if (players > game.maxPlayers && !game.orMore) return null;
    if (game.exceptPlayers?.includes(players)) return null;
    if (players > game.maxPlayers) {
      score -= 1;
      extras.push(`For ${game.maxPlayers} or more, says the publisher`);
    }
    if (stopsAtTen(game, players)) extras.push("For ten at most");
    if (players <= 2 && game.maxPlayers === players) score += 1.5;
    if (players === 1 && game.evenings[0] === "together" && !note) score += 0.5;
    if (players === 1 && game.evenings[0] === "clash") score -= 1;
    if (note && note.fit <= TOO_THIN) {
      misses.push(noteText(note, game, players));
      missedOn.push("players");
      // A game made for two that "also works" with more is no answer for a crowd of nine.
      distance += 0.5 - note.fit + Math.max(players - game.maxPlayers, 0) * ONE_TOO_MANY;
    } else {
      const fit = note?.fit ?? 0;
      score += fit < 0 && players > 1 ? fit * WARNED : fit;
      // Four people at a game for up to twelve are at its edge, not in its middle, unless its note
      // has judged that already. One with a fit of 0 only says what changes for them.
      const spare = game.maxPlayers - players;
      if (players > 1 && spare > 2 && fit === 0) score -= Math.min((spare - 2) * 0.3, 1.2);
    }
  } else if (game.minPlayers > 4 || game.maxPlayers < 4 || isTooThin(game, 4)) {
    // Nobody said how many are playing, so a game for a special number is a long shot.
    score -= 2;
  }

  // Time
  const limit = answers.time === "evening" ? Infinity : Number(answers.time ?? Infinity);
  if (answers.time) {
    const length = duration(game, players);
    if (!length && limit <= LONGER_THAN[game.depths[0]]) {
      misses.push(`Probably longer than your ${YOUR_TIME[answers.time]}, though we have no exact time.`);
      missedOn.push("time");
      distance += 1 + (USUAL_MINUTES[game.depths[0]] / limit - 1) * TWICE_THE_TIME;
    } else if (!length && limit !== Infinity) {
      unknowns.push("We don't know how long it takes.");
    } else if (length) {
      const { low, high, likely, isFullTable } = length;
      const yourTime = YOUR_TIME[answers.time];
      if (high <= limit) {
        const rounds = game.depths[0] === "deep" ? null : roundsText(high, limit);
        if (rounds) extras.push(rounds);
        firstTime = firstTimeText(game, high, limit);
        if (firstTime) score -= game.depths[0] !== "deep" ? 0.8 : high > limit * 0.85 ? 4 : 2;
      } else {
        firstTime = firstTimeText(game, high, limit);
        const range = minutesText(low, high);
        if (low > limit) misses.push(`It takes ${range}, longer than your ${yourTime}.`);
        else if (likely <= limit) misses.push(`It can run past your ${yourTime}: ${range}.`);
        else if (isFullTable) misses.push(`With ${NUMBER_WORDS[players!]}, count on more than your ${yourTime}: ${range}.`);
        else misses.push(`Count on more than your ${yourTime}: ${range}.`);
        missedOn.push("time");
        // Nobody plays a deep game for the first time in half an hour, whatever the box says.
        const needed = Math.max(low > limit ? high : likely, game.depths[0] === "deep" ? LONGER_THAN.deep : 0);
        const over = Math.max(needed / limit - 1, 0);
        const perhapsOver = Math.max(high - Math.max(needed, limit), 0) / limit;
        distance += 1 + over * TWICE_THE_TIME + perhapsOver / 2;
      }
      // A large group, or one that came to laugh, plays a short party game again and again.
      const playsAgain =
        game.evenings.includes("party") &&
        (answers.evening === "party" || (players !== null && players >= 7));
      if (high <= limit) score += timePoints(high, limit, playsAgain);
      if (low >= 240) score -= 1.5; // More than most evenings hold
    }
  }

  // Kind of evening
  const evening = answers.evening as Evening | "any" | undefined;
  if (evening === "any") {
    score += SURPRISE * chance(game.name, answers.draw ?? 0);
  } else if (evening) {
    if (game.evenings.includes(evening)) {
      if (game.evenings[0] === evening) score += 1;
    } else {
      misses.push(`It's more ${EVENINGS[game.evenings[0]].phrase}.`);
      missedOn.push("evening");
      distance += eveningMiss(game, evening);
    }
  } else if (players !== null && players >= CROWD && game.evenings[0] === "puzzle") {
    score -= 4; // So many people have probably come to talk, so quiet waits until someone asks for it.
  }

  // Depth
  if (answers.depth) {
    const miss = depthMiss(game, answers.depth as Depth);
    if (miss) {
      misses.push(miss.text);
      missedOn.push("depth");
      distance += miss.distance;
    } else if (game.depths[0] === answers.depth) {
      score += 1;
    }
  } else {
    score += depthPoints(game, answers, limit);
  }

  // Youngest player
  const forChildren = game.tags.includes("children");
  const youngest = Number(answers.youngest);
  if (youngest) {
    const tooYoungBy = Math.max(0, likelyAge(game) - youngest);
    if (tooYoungBy > 0) {
      misses.push(
        game.notForChildren
          ? "Its subject isn't for children."
          : game.age === null
            ? "We don't know the age on the box, but most games like it are for older players."
            : `The box says age ${game.age} and up.`
      );
      missedOn.push("youngest");
    } else if (game.age === null) {
      unknowns.push("We don't know the age on the box.");
    }
    distance += (TOO_YOUNG * tooYoungBy) / youngest;
    // So a box that gives this age goes before a game where we only expect it
    if (tooYoungBy > 0 && game.age === null) distance += 1;
  }
  if (forChildren && !(youngest <= 10)) {
    misses.push("It's made for young children.");
    missedOn.push("youngest");
    distance += 2.5;
  }
  if (forChildren) score += youngest <= 8 ? 1 : -3;
  if (forChildren && youngest && game.age !== null && youngest - game.age >= 2) score -= 1;

  if (game.ruleWords !== null) {
    const reading = readingMinutes(game.ruleWords);
    // The remark for a first game stands right above and may have given the same number.
    if (!firstTime?.includes(`about ${reading} minutes`)) extras.push(`Rules: ${reading} min to read`);
  }

  // Awards: the only outside sign of quality in these facts
  const awards = bestAwardFirst(game);
  if (awards.length > 0) {
    extras.push(awardText(awards[0]));
    score += 0.5 * (awardPoints(awards[0]) + 0.4 * Math.min(awards.length - 1, 2));
  }
  if (game.playedOnce) score -= 1.5;

  // Not knowing something is a step away only once a game already misses something else.
  distance = misses.length > 0 ? distance + unknowns.length : 0;

  const suited = game.evenings.find((kind) => kind === evening) ?? game.evenings[0];
  return {
    game,
    evening: suited,
    depth: depthText(game, answers.depth),
    depthSide: depthSide(game, answers.depth),
    asAsked:
      misses.length > 0 && suited === evening ? `It's ${EVENINGS[suited].phrase}, as you asked.` : null,
    tableNote:
      note && note.fit > TOO_THIN
        ? { text: noteText(note, game, players!), isWarning: note.fit < 0 }
        : null,
    firstTime,
    extras,
    misses,
    unknowns,
    missedOn,
    distance,
    score,
  };
}

/** Whether the box says that the youngest player is old enough. */
function suitsYoungest({ game, missedOn }: Match): boolean {
  return game.age !== null && !missedOn.includes("youngest");
}

/**
 * Games that share most of their rules: one is another edition, size, map, theme or season of the
 * other, or its sequel. Two of them are hardly a choice, so the finder suggests them together only when
 * nothing else fits, and a list shows only one.
 *
 * Each line is a family, given by how its games' names begin. A shared name is not enough: the Star
 * Wars games have only their film in common, and Skull and Skull King only a word. A test finds the
 * names that begin alike, so that somebody decides on each of them.
 */
const FAMILIES: string[][] = [
  ["7 Wonders"],
  ["Aeon's End"],
  ["Age of Steam", "Railways of the World"],
  ["Agricola", "Caverna"],
  ["Azul"],
  ["Battlestar Galactica", "Unfathomable"],
  ["Between Two Cities", "Between Two Castles"],
  ["Blitzkrieg!", "Paolo Mori's Blitzkrieg!", "Caesar!"],
  ["Brass"],
  ["Carcassonne"],
  ["Century"],
  ["Chronicles of Crime"],
  ["Clank"],
  ["Codenames"],
  ["Commands & Colors", "Memoir '44", "BattleLore", "Star Wars: Battle of Hoth"],
  ["Descent: Journeys in the Dark", "Star Wars: Imperial Assault"],
  ["Dixit", "Stella: Dixit Universe"],
  ["Dune: Imperium"],
  ["Dwellings of Eldervale", "Andromeda's Edge"],
  ["Endeavor"],
  ["Everdell"],
  ["Forbidden Island", "Forbidden Desert"],
  ["Gloomhaven", "Frosthaven"],
  ["Great Western Trail"],
  ["Kingdomino", "Queendomino", "Dragomino"],
  ["Legendary"],
  ["Letters from Whitechapel", "Whitehall Mystery"],
  ["Libertalia"],
  ["Maracaibo", "Pirates of Maracaibo"],
  ["Monikers", "Time's Up!"],
  ["Nemesis"],
  ["Pandemic", "Iberia", "Reign of Cthulhu", "Fall of Rome", "Star Wars: The Clone Wars", "The Lord of the Rings: Fate of the Fellowship"],
  ["Puerto Rico", "San Juan"],
  ["Race for the Galaxy", "Roll for the Galaxy"],
  ["Rhino Hero"],
  ["Scythe", "My Little Scythe"],
  ["Splendor"],
  ["Star Realms", "Hero Realms"],
  ["Sushi Go"],
  ["Terra Mystica", "Gaia Project", "Age of Innovation"],
  ["Terraforming Mars"],
  ["That's Pretty Clever", "Twice as Clever"],
  ["The Crew"],
  ["The Fox in the Forest"],
  ["The Resistance"],
  ["The Voyages of Marco Polo", "Marco Polo II"],
  ["Ticket to Ride"],
  ["Unmatched"],
  ["Welcome To"],
  ["Wingspan", "Wyrmspan", "Finspan"],
  ["Wizard", "Skull King"],
];

/** Without capitals, accents, punctuation and a "The" in front, and with a space after each word. */
export function plainName(name: string): string {
  const words = name.normalize("NFD").replace(/[^\p{L}\p{N}\s]/gu, "").toLowerCase().split(/\s+/).filter(Boolean);
  return `${words.join(" ").replace(/^the /, "")} `;
}

const FAMILY_STARTS = FAMILIES.flatMap((starts, family) => starts.map((start) => ({ family, start: plainName(start) })));
const familyByName = new Map<string, number | undefined>();

function familyOf(name: string): number | undefined {
  if (!familyByName.has(name)) {
    const plain = plainName(name);
    familyByName.set(name, FAMILY_STARTS.find(({ start }) => plain.startsWith(start))?.family);
  }
  return familyByName.get(name);
}

/** "Codenames" and "Codenames: Duet" are one family, and so are "Wingspan" and "Finspan". A game is its own family. */
export function sameFamily(a: { name: string }, b: { name: string }): boolean {
  if (a.name === b.name) return true;
  const family = familyOf(a.name);
  return family !== undefined && family === familyOf(b.name);
}

function comparedTags({ tags, shownOnly }: FinderGame): string[] {
  return shownOnly ? tags.filter((tag) => !shownOnly.includes(tag)) : tags;
}

/**
 * Lowers a game's chance when it is much like one already picked, so that three picks are a real
 * choice. A mood or depth that was asked for is no likeness. When nothing fits, that means one pick that keeps the time and one that keeps the mood.
 */
function likeness({ game, missedOn }: Match, picked: Match[], answers: Answers): number {
  const wantsOneMood = answers.evening !== undefined && answers.evening !== "any";
  return picked.reduce((total, other) => {
    if (sameFamily(game, other.game)) return total + 100;
    const otherTags = comparedTags(other.game);
    const sharedTags = comparedTags(game).filter((tag) => otherTags.includes(tag)).length;
    const sameEvening = !wantsOneMood && missedOn.length === 0 && game.evenings[0] === other.game.evenings[0];
    const sameDepth = !answers.depth && game.depths[0] === other.game.depths[0];
    const bothDeep = sameDepth && game.depths[0] === "deep"; // One is plenty when nobody asked
    const sameMiss = missedOn.length > 0 && missedOn.join() === other.missedOn.join();
    return total + (sameEvening ? 1.5 : 0) + (bothDeep ? 3 : sameDepth ? 0.7 : 0) + sharedTags * 0.5 + (sameMiss ? 2 : 0);
  }, 0);
}

/**
 * The three picks and everything else that suits the answers. `putAside` holds the names of games
 * that the visitor has or doesn't want, oldest first. Each is taken out in that order, so that the
 * next best game takes its place and the other two picks stay where they are.
 */
export function findGames(
  games: FinderGame[],
  answers: Answers,
  putAside: readonly string[] = []
): Results {
  const matches = games
    .map((game) => match(game, answers))
    .filter((found) => found !== null)
    .sort((a, b) => b.score - a.score || a.game.name.localeCompare(b.game.name, "en"));

  const fits = matches.filter((m) => m.misses.length === 0 && m.unknowns.length === 0);
  const unsure = matches.filter((m) => m.misses.length === 0 && m.unknowns.length > 0);
  const missing = matches
    .filter((m) => m.misses.length > 0)
    .sort((a, b) => a.distance - b.distance || b.score - a.score);

  const aside = new Set<string>();
  const bestBeside = (others: Match[]): Match | undefined => {
    const worth = (m: Match) => m.score - likeness(m, others, answers) - m.distance * 3;
    // The last of three is for the youngest, if neither of the others is.
    const forYoungest = Number(answers.youngest) && others.length === 2 && !others.some(suitsYoungest);
    // It also keeps the time or the kind of evening if both others miss it and something near keeps it.
    const missedByBoth = (["time", "evening"] as const).filter(
      (question) => others.length === 2 && others.every((m) => m.missedOn.includes(question))
    );
    const keepsMissed = (m: Match) => m.distance <= CLOSE_ENOUGH && missedByBoth.some((question) => !m.missedOn.includes(question));
    const pools = [fits, unsure, missing.filter(keepsMissed), missing];
    if (forYoungest) pools.unshift(matches.filter(suitsYoungest));
    for (const pool of pools) {
      const left = pool.filter((m) => !others.includes(m) && !aside.has(m.game.name));
      if (left.length > 0) return left.reduce((best, m) => (worth(m) > worth(best) ? m : best));
    }
  };

  const picks: Match[] = [];
  while (picks.length < 3) {
    const next = bestBeside(picks);
    if (!next) break;
    picks.push(next);
  }
  picks.sort((a, b) => a.distance - b.distance);
  for (const name of putAside) {
    aside.add(name);
    const place = picks.findIndex((m) => m.game.name === name);
    if (place === -1) continue;
    const next = bestBeside(picks.filter((m) => m.game.name !== name));
    picks.splice(place, 1, ...(next ? [next] : []));
  }

  const isLeft = (m: Match) => !picks.includes(m) && !aside.has(m.game.name);
  return {
    picks,
    fits: fits.filter(isLeft),
    unsure: unsure.filter(isLeft),
    close: missing.filter((m) => isLeft(m) && m.distance <= CLOSE_ENOUGH).slice(0, CLOSE_SHOWN),
    fitCount: fits.filter((m) => !aside.has(m.game.name)).length,
    asideThatFit: fits.filter((m) => aside.has(m.game.name)).map((m) => m.game.name),
    isFarOff: picks.some((m) => m.misses.length > 0) && missing.every((m) => m.distance > CLOSE_ENOUGH),
    suitYoungestCount: Number(answers.youngest) ? picks.filter(suitsYoungest).length : 0,
  };
}

// ---------------------------------------------------------------- When nothing fits

/** One answer changed, so that games fit everything again. */
export interface Swap {
  question: QuestionId;
  /** The answer that gives way and what stands in its place, as the form words them. */
  from: string;
  to: string;
  /** All answers after the change. */
  answers: Answers;
  /** The three games that these answers bring. All of them fit. */
  picks: string[];
  fitCount: number;
}

/** Whoever has 20 minutes may stay for an hour, but not for the evening. */
const LONGER_AT_MOST = 2;

/** Minutes of a whole evening, for judging how much more than an hour or two it is. */
const WHOLE_EVENING = 240;
/** For giving up the kind of evening altogether, which is what people care about most. */
const ANY_EVENING = 6;
/** With more of them, a phone's first screen would show no game. */
const MOST_SWAPS = 2;

interface StandIn {
  /** Undefined takes the answer away. */
  value: string | undefined;
  /** How much the visitor gives up, measured as for a game that misses this. */
  distance: number;
}

/** What could stand in for an answer, the nearest first. */
function standIns(question: Question, value: string): StandIn[] {
  const values = question.options.map((option) => option.value);
  const place = values.indexOf(value);
  if (question.id === "time") {
    // Every game that fits in less time fits in this time too, so only more of it can help.
    return values.slice(place + 1, place + 1 + LONGER_AT_MOST).map((longer) => {
      const minutes = longer === "evening" ? WHOLE_EVENING : Number(longer);
      return { value: longer, distance: 1 + (minutes / Number(value) - 1) * TWICE_THE_TIME };
    });
  }
  if (question.id === "depth") {
    return values
      .map((other, index) => ({ value: other, distance: DEPTH_STEP * Math.abs(index - place) }))
      .filter(({ distance }) => distance > 0)
      .sort((a, b) => a.distance - b.distance);
  }
  if (question.id === "evening" && value !== "any") {
    return [{ value: undefined, distance: ANY_EVENING }];
  }
  return []; // Who is at the table isn't a wish.
}

/**
 * When no game fits everything: the changes to a single answer that bring at least three games that
 * fit, the smallest change first. `given` are the answers of the page itself, which its visitors
 * can't change.
 */
export function findSwaps(
  games: FinderGame[],
  answers: Answers,
  putAside: string[] = [],
  given: Answers = {}
): Swap[] {
  const swaps: (Swap & { distance: number })[] = [];
  for (const question of MAIN_QUESTIONS) {
    const value = answers[question.id];
    if (!value || given[question.id]) continue;
    const label = (of: string) => question.options.find((option) => option.value === of)!.label;
    for (const { value: standIn, distance } of standIns(question, value)) {
      const changed = { ...answers, [question.id]: standIn };
      const { picks, fitCount } = findGames(games, changed, putAside);
      if (fitCount < 3) continue;
      swaps.push({
        question: question.id,
        from: label(value),
        to: standIn ? label(standIn) : "Any kind of evening",
        answers: changed,
        picks: picks.map(({ game }) => game.name),
        fitCount,
        distance,
      });
      break;
    }
  }
  return swaps.sort((a, b) => a.distance - b.distance).slice(0, MOST_SWAPS);
}
