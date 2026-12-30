/**
 * Pages that answer one question with a list, made only from data/finder-games.json: the facts that
 * this site collected itself. See "Lists on our own data" in the README. Nothing here may import
 * games.ts or anything else that holds BoardGameGeek's data.
 *
 * The lists come from the finder's own rules. The texts name no game and give no number that isn't
 * worked out here, so that a corrected fact can't leave a wrong sentence behind.
 */
import {
  findGames,
  readingMinutes,
  sameFamily,
  type Answers,
  type Evening,
  type FinderGame,
  type Match,
  type QuestionId,
} from "./evening-finder.ts";

export const OWN_LISTS_PATH = "/board-games";

/** More than this is a catalogue, not an answer. `most` cuts the groups, and a test holds every page to it. */
export const MOST_GAMES = 24;

/** Fewer games than this make a thin page, which harms the whole site. A test holds every page to it. */
export const FEWEST_GAMES = 8;

interface GroupRule {
  heading: string;
  /** Said under the heading. */
  text?: string;
  /** Takes what the groups before it have left. */
  keep: (match: Match) => boolean;
  most?: number;
  /** Comes before the others in the group. */
  first?: (match: Match) => boolean;
}

interface Column {
  label: string;
  text: (game: FinderGame) => string;
}

/** The headings under which other pages link to these ones. */
export const OWN_LIST_TOPICS = {
  "big-group": "For big groups",
  children: "With children",
  "short-time": "Short on time",
} as const;

export type OwnListTopic = keyof typeof OWN_LIST_TOPICS;

export interface OwnListPage {
  slug: string;
  topic: OwnListTopic;
  /** For breadcrumbs and links. */
  label: string;
  title: string;
  h1: string;
  description: string;
  /** The three games to start with suit these, and the link to the finder has them filled in. */
  answers: Answers;
  /** The one of them that the link to the finder leaves for the visitor to answer. */
  leavesOpen?: QuestionId;
  /** Games that suit any of these belong on the page, those of the first table first. Without it, `answers`. */
  tables?: Answers[];
  /** What the question asks beyond what the finder can. */
  keep?: (game: FinderGame) => boolean;
  groups: GroupRule[];
  /** Opens with the best of each group, on a page whose groups are the answer. */
  startsWithGroups?: boolean;
  /** Narrows down the three that the page opens with. */
  startsWith?: (match: Match) => boolean;
  /** Before the names of three games: "With eight people, start with". */
  lead: string;
  /** After them. `suitable` is how many of our `all` games suit the question. */
  intro: (counts: { suitable: number; all: number }) => string;
  column?: Column;
  /** Easiest first, by the length of the rules, instead of the finder's order. */
  byRules?: boolean;
  /** Set where the advice says it once for all the games. */
  hidesFirstTime?: boolean;
  advice: { heading: string; text: string }[];
  finderLinkText: string;
  /** Slugs of other pages like this one. */
  related: string[];
  /** Pages elsewhere on the site. */
  wider?: { path: string; text: string }[];
}

export interface OwnList {
  /** Three to start with. All of them are in the groups too. */
  start: Match[];
  groups: { heading: string; text?: string; matches: Match[] }[];
  suitable: number;
}

const mainly =
  (...evenings: Evening[]) =>
  ({ game }: Match) =>
    evenings.includes(game.evenings[0]);
const tagged =
  (tag: string) =>
  ({ game }: Match) =>
    game.tags.includes(tag);
const isEasyFit = ({ tableNote }: Match) => !tableNote?.isWarning;
/** We can say why it's good with this many people. */
const isGoodAtTable = ({ tableNote }: Match) => tableNote != null && !tableNote.isWarning;
const takesTen = ({ game }: Match) => game.maxPlayers >= 10 || game.orMore;
/** Suits this many too, and nothing speaks against it. For a text that promises more than one number. */
const isEasyWith = (players: string, { game }: Match) =>
  suitableMatches([game], [{ players }]).some(isEasyFit);
/** Somebody at the table may secretly play against the others. */
const hasTraitor = ({ tags }: FinderGame) => tags.includes("hidden roles");
const endsWithin = (minutes: number, { game }: Match) => game.maxMinutes !== null && game.maxMinutes <= minutes;
const everyMatch = () => true;

/** Every game that suits one of the tables in full. A fact we don't know keeps a game out. */
function suitableMatches(games: FinderGame[], tables: Answers[]): Match[] {
  const found = new Map<string, Match>();
  for (const answers of tables) {
    const { picks, fits } = findGames(games, answers);
    const matches = [...picks.filter((m) => m.misses.length === 0 && m.unknowns.length === 0), ...fits];
    // The three picks come in an order of their own, made for variety
    matches.sort((a, b) => b.score - a.score || a.game.name.localeCompare(b.game.name, "en"));
    for (const match of matches) {
      if (!found.has(match.game.name)) found.set(match.game.name, match);
    }
  }
  return [...found.values()];
}

export function buildOwnList(page: OwnListPage, all: FinderGame[]): OwnList {
  const games = page.keep ? all.filter(page.keep) : all;
  const suitable = suitableMatches(games, page.tables ?? [page.answers]);
  if (page.byRules) suitable.sort((a, b) => a.game.ruleWords! - b.game.ruleWords!);

  // What the page opens with has to be on it, even where a group is cut short.
  // Nor does it open with a game that is less good with this many people.
  const canStart = (match: Match) =>
    (page.startsWith?.(match) ?? true) && page.groups.some(({ keep }) => keep(match));
  const starters = suitableMatches(games, [page.answers]).filter((m) => isEasyFit(m) && canStart(m));
  const picks = page.startsWithGroups
    ? []
    : findGames(starters.map(({ game }) => game), page.answers).picks;
  const rank = (match: Match) => (picks.some(({ game }) => game === match.game) ? 0 : 1);
  const isLikePick = (match: Match) =>
    picks.some(({ game }) => game !== match.game && sameFamily(game, match.game));

  const taken: FinderGame[] = [];
  const groups = page.groups.map(({ heading, text, keep, most = Infinity, first = everyMatch }) => {
    const place = (match: Match) => rank(match) * 2 + (first(match) ? 0 : 1);
    const matches: Match[] = [];
    for (const match of [...suitable].sort((a, b) => place(a) - place(b))) {
      if (matches.length === most) break;
      // One game of each family, such as one of the two called The Crew
      if (isLikePick(match) || taken.some((game) => sameFamily(game, match.game)) || !keep(match)) continue;
      taken.push(match.game);
      matches.push(match);
    }
    if (page.byRules) matches.sort((a, b) => a.game.ruleWords! - b.game.ruleWords!);
    return { heading, text, matches };
  });

  const start = page.startsWithGroups
    ? groups.slice(0, 3).map(({ matches }) => matches[0])
    : picks.map(({ game }) => suitable.find((match) => match.game === game)!);
  return { start, groups, suitable: suitable.length };
}

export const ownListPath = ({ slug }: OwnListPage) => `${OWN_LISTS_PATH}/${slug}`;

export function findOwnListPage(slug: string): OwnListPage | undefined {
  return OWN_LIST_PAGES.find((page) => page.slug === slug);
}

const LONGEST_SHORT_RULES = 5;
const isShortRulebook = ({ ruleWords }: FinderGame) =>
  ruleWords !== null && readingMinutes(ruleWords) <= LONGEST_SHORT_RULES;

const DEEP_TABLES = ["4", "3", "2", "1"].map(
  (players): Answers => ({ players, time: "120", depth: "deep" })
);

/** "1–4": the numbers of players that suit a game and with which it ends within two hours. */
function withinTwoHours(game: FinderGame): string {
  const counts = Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => {
    const [match] = suitableMatches([game], [{ players: String(n), time: "120" }]);
    return match !== undefined;
  });
  const isRow = counts.every((n, i) => i === 0 || n === counts[i - 1] + 1);
  if (counts.length === 1) return String(counts[0]);
  return isRow ? `${counts[0]}–${counts.at(-1)}` : counts.join(", ");
}

export const OWN_LIST_PAGES: OwnListPage[] = [
  {
    slug: "for-7-players",
    topic: "big-group",
    label: "Games for 7 players",
    title: "Board Games for 7 Players, from Strategy to Party",
    h1: "Board Games for 7 Players",
    description:
      "Games that take seven people at one table: some to plan and build, some to win together and some for a laugh. See how long each one takes and why it suits seven.",
    answers: { players: "7" },
    startsWith: (match) => isGoodAtTable(match) && match.game.maxPlayers === 7,
    lead: "With seven people, start with",
    intro: ({ suitable, all }) =>
      `Seven is an awkward number, because many boxes stop at four, five or six. Of the ${all} games we have facts on, ${suitable} suit seven. These are the ones to look at first, starting with those that give you something to plan.`,
    groups: [
      { heading: "Something to plan or build", keep: (m) => mainly("build", "clash")(m) && m.game.depths[0] !== "deep", most: 5 },
      { heading: "All on the same side", keep: (m) => mainly("together")(m) && isEasyFit(m), most: 4 },
      {
        heading: "For laughs",
        keep: (m) => mainly("party")(m) && isEasyFit(m),
        // The others are on the page for eight too
        first: ({ game }) => game.maxPlayers === 7,
        most: 6,
      },
    ],
    advice: [
      {
        heading: "Look at what you do between your turns",
        text: "With seven people, waiting is what spoils an evening. A game that gives each person five minutes a round keeps you waiting for half an hour. Look for games where everybody acts at once, or where other people’s turns concern you too.",
      },
      {
        heading: "Consider two tables",
        text: "A table of three and a table of four have far more games to choose from than seven people do. If some of you want to think and others want to talk, two tables can be kinder than one compromise.",
      },
      {
        heading: "Check the edition",
        text: "Some games reach seven only in one edition, or with extra parts. Where we know of that, it stands beside the game.",
      },
    ],
    finderLinkText: "Find a game for seven that also fits your time and mood",
    related: ["for-8-players", "for-6-players-under-an-hour", "co-op-for-5-or-6-players"],
  },
  {
    slug: "for-8-players",
    topic: "big-group",
    label: "Games for 8 players",
    title: "Board Games for 8 Players, in Teams or All Together",
    h1: "Board Games for 8 Players",
    description:
      "What can eight people play at one table? Games in two teams and games for everybody at once, with how long each one takes and how it plays with eight.",
    answers: { players: "8" },
    startsWith: isGoodAtTable,
    lead: "With eight people, start with",
    intro: ({ suitable, all }) =>
      `Of the ${all} games we have facts on, ${suitable} take eight and still work. Most of them are quick, because long turns and eight people don’t go together. Choose first how you want to sit: in two teams, or everybody together. These are the ones to look at first. If more people may come, look at the third list.`,
    groups: [
      { heading: "In two teams", keep: (m) => tagged("teams")(m) && isGoodAtTable(m) && m.game.maxPlayers < 10, most: 6 },
      {
        heading: "Everybody together",
        text: "Each for themselves, or all on one side.",
        keep: (m) => mainly("party", "together")(m) && !tagged("teams")(m) && isGoodAtTable(m) && m.game.maxPlayers < 10,
        most: 8,
      },
      {
        heading: "In case a ninth and a tenth turn up",
        text: "These take ten or more, in teams or all together, so nobody has to sit out.",
        keep: (m) => isEasyFit(m) && takesTen(m) && isEasyWith("9", m) && isEasyWith("10", m),
        most: 3,
      },
    ],
    advice: [
      {
        heading: "Teams make eight feel like two",
        text: "In two teams you wait for one other turn, not for seven, and there is always somebody to talk to. It also helps people who don’t know the game, because a team can carry them through the first round.",
      },
      {
        heading: "Plan for the one who cancels",
        text: "Invite eight, and seven or nine may come. The number of players beside each game shows which ones don’t mind.",
      },
      {
        heading: "Or play four and four",
        text: "If what you want is a longer game with a plan, two tables of four will serve you better than one table of eight.",
      },
    ],
    finderLinkText: "Find a game for eight that also fits your time and mood",
    related: ["for-10-or-more-people", "for-7-players", "strategy-for-4-players-under-an-hour"],
  },
  {
    slug: "for-10-or-more-people",
    topic: "big-group",
    label: "Games for 10 or more",
    title: "Board Games for 10 or More People at One Table",
    h1: "Board Games for 10 or More People",
    description:
      "Games that really take ten people or more: in teams, with secret roles or each for themselves. See how many each one takes, how long it lasts and from what age.",
    answers: { players: "10" },
    // The title says "or more", so not with a game that stops at ten
    startsWith: (match) => isGoodAtTable(match) && match.game.maxPlayers > 10 && match.game.depths[0] === "easy",
    lead: "With ten people or more, start with",
    intro: ({ suitable, all }) =>
      `Few boxes go this far: ${suitable} of the ${all} games we have facts on. These are the ones to start with. Check the number of players before you choose, because a game may stop at exactly ten.`,
    groups: [
      { heading: "Somebody is hiding something", keep: (m) => tagged("hidden roles")(m) && isEasyFit(m), most: 6 },
      { heading: "In teams", keep: (m) => tagged("teams")(m) && isEasyFit(m), most: 6 },
      {
        heading: "Everybody together",
        text: "Each for themselves, or all on one side.",
        keep: (m) => !tagged("hidden roles")(m) && !tagged("teams")(m) && isEasyFit(m),
        most: 6,
      },
    ],
    advice: [
      {
        heading: "Count again on the day",
        text: "Large groups grow and shrink. A game in teams copes with a late guest or an early goodbye, while one with a fixed role for each person doesn’t.",
      },
      {
        heading: "Choose somebody to run it",
        text: "Ten people won’t all listen to the rules. Pick a game that one person can explain in a few sentences, let that person read the rules beforehand, and start with a round that doesn’t count.",
      },
      {
        heading: "Ask before you choose a game about lying",
        text: "Some people love to be accused of something they didn’t do, and some hate it. One unhappy person can sink the evening, so ask first.",
      },
    ],
    finderLinkText: "Find a game for ten or more that also fits your time and mood",
    related: ["for-8-players", "for-7-players"],
  },
  {
    slug: "for-6-year-olds-and-adults",
    topic: "children",
    label: "Games for 6-year-olds",
    title: "Board Games for 6-Year-Olds and Their Parents",
    h1: "Board Games for 6-Year-Olds and Their Parents",
    description:
      "Games whose box says age six or younger, picked so that a child has a fair chance against an adult. With playing times, and a few for next year.",
    answers: { youngest: "6" },
    tables: [{ youngest: "6" }, { youngest: "8" }],
    // The text promises half an hour or less for the first two lists, and that experience counts for little.
    // Go and Blokus are for small children too, by the box, but there the better player wins.
    keep: ({ age, maxMinutes, evenings, tags }) =>
      age === 7 ||
      (age !== null && age < 7 && maxMinutes !== null && maxMinutes <= 30 &&
        (tags.includes("children") || evenings[0] === "party" || evenings[0] === "together")),
    lead: "With a six-year-old at the table, start with",
    intro: () =>
      "In the first two lists, a good memory, a quick eye, a steady hand or plain luck counts for more than experience, so no grown-up has to lose on purpose. Each of those games is over in half an hour or less.",
    groups: [
      { heading: "The box says 5 or younger", keep: ({ game }) => game.age! <= 5, most: 8 },
      { heading: "The box says 6 and up", keep: ({ game }) => game.age === 6, most: 8 },
      {
        heading: "For next year, or a keen six-year-old",
        text: "The box says 7 and up. Sit beside your child for the first game.",
        keep: ({ game }) => game.age === 7,
        most: 4,
      },
    ],
    advice: [
      {
        heading: "Losing is the hard part",
        text: "At six, many children take losing badly. A game where you all win or lose together takes the sting out, and so does one that is over so quickly that the next begins before the tears do.",
      },
      {
        heading: "Look for reading",
        text: "The age on a box doesn’t tell you how much there is to read. If your child doesn’t read yet, look at a picture of the cards before you buy.",
      },
      {
        heading: "Choose one that you like too",
        text: "You’ll play it many times. A game that bores you is one that you’ll find reasons to put off.",
      },
    ],
    finderLinkText: "Say how many of you play, and get three games for a six-year-old",
    related: ["for-8-year-olds-and-adults", "co-op-for-families"],
  },
  {
    slug: "for-8-year-olds-and-adults",
    topic: "children",
    label: "Games for 8-year-olds",
    title: "Board Games for 8-Year-Olds That Adults Enjoy Too",
    h1: "Board Games for 8-Year-Olds That Adults Enjoy Too",
    description:
      "At eight, a child can join in real family games. These say age 7 or 8 on the box and give adults something to think about, with times, players and the reason for each.",
    answers: { players: "4", youngest: "8" },
    startsWith: (match) => match.game.depths[0] === "easy" && endsWithin(45, match),
    keep: ({ age, tags }) => age !== null && age >= 7 && !tags.includes("children"),
    lead: "With an eight-year-old at the table, start with",
    intro: ({ suitable }) =>
      `Eight is the age on the box of many games that adults buy for themselves, so you no longer need a children’s game. We have ${suitable} that suit a group of four with an eight-year-old, and these are the ones to look at first.`,
    groups: [
      { heading: "A step up: more to think about", keep: ({ game }) => game.depths.includes("medium"), most: 4 },
      { heading: "Easy to learn, with a plan to make", keep: (m) => mainly("puzzle", "build", "clash")(m) && m.game.depths[0] === "easy", most: 6 },
      { heading: "Quick ones, for laughs or together", keep: (m) => mainly("party", "together")(m) && isEasyFit(m) && endsWithin(45, m), most: 5 },
    ],
    advice: [
      {
        heading: "The age on the box is a guide",
        text: "It’s the publisher’s, and children differ. One who already plays a lot can often go a step further, and one who has just started may be happier with something quicker.",
      },
      {
        heading: "Play a practice round first",
        text: "Let everybody say aloud what they could do on their turn, and why. A child learns the rules faster that way, and nobody minds who wins a trial round. Only a game about staying silent is spoilt by it.",
      },
      {
        heading: "Watch the clock, not only the age",
        text: "Half an hour is long for some eight-year-olds. Start with a short game, and keep the longer one for a rainy afternoon.",
      },
    ],
    finderLinkText: "Say how long you have, and get three games for an eight-year-old",
    related: ["for-6-year-olds-and-adults", "co-op-for-families", "rules-in-5-minutes"],
  },
  {
    slug: "co-op-for-families",
    topic: "children",
    label: "Co-op games for families",
    title: "Co-op Board Games for Families, by the Child’s Age",
    h1: "Co-op Board Games for Families",
    description:
      "Board games where parents and children win or lose together, sorted by the age on the box: up to 7, from 8 and from 10. With playing times and what makes each one work.",
    answers: { evening: "together", youngest: "8" },
    tables: ["6", "8", "10"].map((youngest) => ({ evening: "together", youngest })),
    keep: (game) => game.evenings[0] === "together" && !hasTraitor(game),
    startsWithGroups: true,
    lead: "To play on the same side as your children, start with",
    intro: ({ suitable }) =>
      `The first is for the youngest, the second for eight and up, and the third for ten and up. In all of these you win or lose together, so no child is beaten by a parent, a brother or a sister. We have ${suitable} such games, and these are the ones to look at first.`,
    groups: [
      {
        heading: "The box says 7 or younger",
        keep: ({ game }) => game.age! <= 7,
        // The page opens with the first of them, for the youngest
        first: ({ game }) => game.age! <= 6,
        most: 6,
      },
      { heading: "The box says 8 and up", keep: ({ game }) => game.age === 8, most: 7 },
      { heading: "The box says 10 and up", keep: ({ game }) => game.age === 10 && game.maxPlayers > 2, most: 7 },
    ],
    advice: [
      {
        heading: "Let the child decide",
        text: "In a game that you play together, the adult easily ends up giving the orders. Ask “what would you do?” before you say what you’d do. Games where nobody may talk, or where time is short, solve this by themselves.",
      },
      {
        heading: "Expect to lose sometimes",
        text: "A game that you always win together soon gets dull. Most have an easier way to start and a harder one for later, so begin with the easy one.",
      },
      {
        heading: "Go by your youngest",
        text: "Older children can enjoy a simpler game when they get to help. The other way round, a small child is soon a spectator.",
      },
    ],
    finderLinkText: "Say how many of you play, and get three games to win together",
    related: ["for-6-year-olds-and-adults", "for-8-year-olds-and-adults", "co-op-for-5-or-6-players"],
  },
  {
    slug: "co-op-for-5-or-6-players",
    topic: "big-group",
    label: "Co-op games for 5 or 6",
    title: "Co-op Board Games for 5 or 6 Players",
    h1: "Co-op Board Games for 5 or 6 Players",
    description:
      "Many co-op games stop at four. These take five or six people on the same side, with times, ages, and an honest word on which ones get crowded at six.",
    answers: { players: "6", evening: "together" },
    tables: [
      { players: "6", evening: "together" },
      { players: "5", evening: "together" },
    ],
    keep: (game) => game.evenings[0] === "together" && !hasTraitor(game),
    startsWith: (match) => isEasyWith("5", match),
    lead: "For six people on the same side, start with",
    intro: ({ suitable }) =>
      `All three take five as well. Many well-known co-op games stop at four. We have ${suitable} that go further, and these are the ones to look at first. Some that say six on the box leave people watching, so we’ve kept those apart.`,
    groups: [
      { heading: "Up to six or more", keep: (m) => m.game.maxPlayers >= 6 && isEasyWith("6", m), most: 8 },
      { heading: "Up to five", keep: ({ game }) => game.maxPlayers === 5, most: 6 },
      {
        heading: "They take six, but it gets crowded",
        text: "The box allows it. Each one says what goes wrong.",
        // Not simply what the first list had no room for
        keep: (m) => m.game.maxPlayers >= 6 && !isEasyFit(m),
        most: 4,
      },
    ],
    advice: [
      {
        heading: "Beware of the one who knows best",
        text: "With five or six on one side, a confident player can end up playing for everybody. Games that limit what you may say, or that make everyone act at the same time, don’t give them the chance.",
      },
      {
        heading: "Short games suit large groups",
        text: "In a long co-op with six, you do something only every sixth turn. Several rounds of a quick one keep everybody busy.",
      },
      {
        heading: "Sharing a seat can work too",
        text: "If you own a co-op for two to four, play it as three pairs, or as two threes, with each pair or three sharing one seat. Two heads on one seat often decide better than one.",
      },
    ],
    finderLinkText: "Find a co-op for your group that also fits your time",
    related: ["co-op-for-families", "for-6-players-under-an-hour", "for-7-players"],
  },
  {
    slug: "for-6-players-under-an-hour",
    topic: "short-time",
    label: "6 players, an hour or less",
    title: "Board Games for 6 Players in an Hour or Less",
    h1: "Board Games for 6 Players in an Hour or Less",
    description:
      "Games for six people that end within the hour, by the publisher’s own time. First the ones with something to plan, then the ones for laughs, with the reason for each.",
    answers: { players: "6", time: "60" },
    startsWith: isGoodAtTable,
    keep: ({ evenings }) => evenings[0] !== "together",
    lead: "For six people with an hour, start with",
    intro: ({ suitable }) =>
      `Many games that say six on the box take far longer with six than with three. We have ${suitable} where even the longest time the publisher gives is an hour or less. If you’d rather all be on the same side, there’s a separate list for that below.`,
    groups: [
      { heading: "With something to plan", keep: (m) => mainly("build", "clash", "puzzle")(m) && isEasyFit(m), most: 7 },
      { heading: "For laughs", keep: (m) => mainly("party")(m) && isEasyFit(m), most: 6 },
    ],
    advice: [
      {
        heading: "Look for turns at the same time",
        text: "The games that stay short with six are mostly those where everybody chooses, draws or bets at once. Where people take turns one by one, each extra person adds waiting.",
      },
      {
        heading: "Leave time for the rules",
        text: "The hour is for playing. Where we know that reading the rules would take you past it, we say so beside the game. It helps if one of you reads them the day before.",
      },
      {
        heading: "Two short games beat one long one",
        text: "If the first turns out not to be for your group, there is still time for another.",
      },
    ],
    finderLinkText: "Say what kind of evening you want, and get three games for six",
    related: ["co-op-for-5-or-6-players", "for-7-players", "strategy-for-4-players-under-an-hour"],
  },
  {
    slug: "strategy-for-4-players-under-an-hour",
    topic: "short-time",
    label: "4-player strategy, an hour or less",
    title: "4-Player Strategy Board Games in an Hour or Less",
    h1: "4-Player Strategy Board Games in an Hour or Less",
    description:
      "Strategy games for four that fit in a weeknight: something to plan, and over within the hour by the publisher’s own time. With ages, times and what makes each one tick.",
    answers: { players: "4", time: "60", depth: "medium" },
    // Working out a hidden code leaves no rival to outplay
    keep: ({ evenings, depths, tags }) =>
      evenings[0] !== "together" && evenings[0] !== "party" && depths[0] === "medium" && !tags.includes("deduction"),
    lead: "For four people who want to think, with an hour to do it, start with",
    intro: ({ suitable }) =>
      `These sit between a family game and a whole evening: enough to plan that a second game goes differently, and over within the hour. We have ${suitable} of them, and here are the first to look at.`,
    groups: [
      { heading: "40 minutes or less", keep: (m) => endsWithin(40, m), most: 6 },
      { heading: "Up to an hour", keep: everyMatch, most: 7 },
    ],
    advice: [
      {
        heading: "The first game takes longer",
        text: "Publishers’ times are for people who know the rules. For a first evening with a game from the second list, keep an hour and a half free.",
      },
      {
        heading: "Decide how much you want to fight",
        text: "In some of these everybody builds their own thing and you compare at the end. In others you take what a friend needed. Neither is better, but four people should agree on it beforehand.",
      },
      {
        heading: "One that also plays with two or three",
        text: "Somebody will cancel. The number of players beside each game shows which ones don’t mind.",
      },
    ],
    finderLinkText: "Say what kind of evening you want, and get three for four players",
    related: ["deep-games-under-2-hours", "for-6-players-under-an-hour", "rules-in-5-minutes"],
  },
  {
    slug: "deep-games-under-2-hours",
    topic: "short-time",
    label: "Deep games under 2 hours",
    title: "Deep Board Games You Can Finish in 2 Hours",
    h1: "Deep Board Games You Can Finish in 2 Hours",
    description:
      "Heavy strategy games that don’t eat the whole evening. See with how many players each one stays within two hours by the publisher’s time, and what makes it deep.",
    answers: { time: "120", depth: "deep", players: "4" },
    // Its link asks how many you are
    leavesOpen: "players",
    tables: DEEP_TABLES,
    // A campaign isn't finished in one evening
    keep: ({ tags }) => !tags.includes("campaign"),
    // Many groups need longer than the publisher says, so these leave time to spare: over in an hour and
    // a half, or usually, and then we can say why it's good with four
    startsWith: (match) => {
      const { depths, minMinutes, maxMinutes } = match.game;
      if (depths[0] !== "deep" || minMinutes === null || maxMinutes === null) return false;
      return maxMinutes <= 90 || (isGoodAtTable(match) && (minMinutes + maxMinutes) / 2 <= 90);
    },
    lead: "For a deep game with four that ends within two hours, start with",
    intro: ({ suitable }) =>
      `We have ${suitable} games that can do it, and these are the first to look at. Two hours is the publisher’s time, for people who know the game. Many groups need longer, and a first evening takes much longer. “Within 2 hours with” shows with how many people each game works and can end in that time. If two hours is a hard limit, play with two or three.`,
    column: { label: "Within 2 hours with", text: withinTwoHours },
    hidesFirstTime: true,
    groups: [
      { heading: "Deep, and over in an hour and a half", keep: (m) => m.game.depths[0] === "deep" && endsWithin(90, m), most: 6 },
      { heading: "Deep, and done in two hours", keep: ({ game }) => game.depths[0] === "deep", most: 8 },
      {
        heading: "One step lighter",
        text: "Still plenty to plan, with less to learn first.",
        keep: ({ game }) => game.depths[0] !== "deep",
        most: 4,
      },
    ],
    advice: [
      {
        heading: "Keep the first evening free",
        text: "A deep game needs explaining, and the first rounds go slowly. Plan for about twice the time on the box, or watch a video of the rules beforehand and play the first half as practice.",
      },
      {
        heading: "Fewer people, same depth",
        text: "One player more can add half an hour. Many of these are as good with three as with four, and end sooner. “Within 2 hours with” shows which ones work with two.",
      },
      {
        heading: "Play one of them often",
        text: "The time comes down with every game, and so does the time spent looking things up. One deep game that you know well fits into an evening more easily than five that you half know.",
      },
    ],
    finderLinkText: "Say how many of you play, and get three deep games",
    related: ["strategy-for-4-players-under-an-hour", "rules-in-5-minutes"],
  },
  {
    slug: "rules-in-5-minutes",
    topic: "short-time",
    label: "Rules in 5 minutes",
    title: "Board Games with Rules You Can Read in 5 Minutes",
    h1: "Board Games with Rules You Can Read in 5 Minutes",
    description:
      "We counted the words in the rulebooks. These games have rules that an adult reads in about five minutes or less, sorted from the shortest, with players, time and age.",
    answers: { depth: "easy" },
    tables: [{}],
    keep: isShortRulebook,
    byRules: true,
    lead: "For a game that you can open and play almost at once, start with",
    intro: ({ suitable }) =>
      `“Easy to learn” is on many boxes, so we counted words instead. For this list we counted ${suitable} games whose rules an average adult reads in about five minutes or less, leaving out those for small children.`,
    column: {
      label: "Rules to read",
      // To the nearest 50, because a count from a scanned rulebook is a few percent out
      text: ({ ruleWords }) =>
        `about ${(Math.round(ruleWords! / 50) * 50).toLocaleString("en-GB")} words, ${readingMinutes(ruleWords!)} min to read`,
    },
    groups: [
      { heading: "For three or more", keep: ({ game }) => game.maxPlayers > 2, most: 16 },
      { heading: "For two", keep: ({ game }) => game.maxPlayers === 2, most: 8 },
    ],
    advice: [
      {
        heading: "One person reads, the others don’t",
        text: "Even short rules are dull when they’re read aloud. Let one person read them alone while the others fetch drinks, and then explain them while pointing at the parts.",
      },
      {
        heading: "Say first how you win",
        text: "People understand a rule better when they know what it’s for. Start with the goal, then what you do on a turn, and leave the exceptions until they come up.",
      },
      {
        heading: "Short rules don’t mean a shallow game",
        text: "Some of the shortest rulebooks belong to games that people play for years. What they save you is the first half hour.",
      },
      {
        heading: "A game that isn’t here may still be short",
        text: "We’ve counted more rulebooks than these, and our full table, linked below, has other short ones. Where a publisher doesn’t let a computer read the rules, we have no count.",
      },
    ],
    finderLinkText: "Say how many of you play, and get three games that are easy to learn",
    related: ["for-8-year-olds-and-adults", "for-10-or-more-people", "strategy-for-4-players-under-an-hour"],
    wider: [{ path: "/how-long-are-board-game-rulebooks", text: "How long are board game rulebooks? The full table" }],
  },
];
