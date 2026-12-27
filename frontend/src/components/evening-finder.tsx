"use client";

import { ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Blocks,
  ChevronDown,
  CircleHelp,
  Handshake,
  Hourglass,
  LucideIcon,
  PartyPopper,
  Puzzle,
  RotateCcw,
  Swords,
  TriangleAlert,
} from "lucide-react";
import FINDER_GAMES from "@/data/finder-games.json";
import { ClickType, onFollow, SEND_NOW, track } from "@/lib/analytics";
import {
  ageText,
  Answers,
  answersFromAddress,
  answersToAddress,
  awardText,
  Evening,
  EVENINGS,
  EXTRA_QUESTIONS,
  findGames,
  FinderGame,
  MAIN_QUESTIONS,
  Match,
  playersText,
  QuestionId,
  rulesText,
  timeText,
} from "@/lib/evening-finder";
import { cn } from "@/lib/utils";

const GAMES = FINDER_GAMES as FinderGame[];

/** Shown before the first answer, so that the page never starts empty. */
const EXAMPLE: Answers = { players: "4", time: "60" };

const LIST_START = 8;

const LOOKS: Record<Evening, { Icon: LucideIcon; tile: string }> = {
  party: { Icon: PartyPopper, tile: "bg-[oklch(0.9_0.075_75)] text-[oklch(0.38_0.09_60)]" },
  together: { Icon: Handshake, tile: "bg-[oklch(0.9_0.05_150)] text-[oklch(0.36_0.07_150)]" },
  puzzle: { Icon: Puzzle, tile: "bg-[oklch(0.9_0.045_240)] text-[oklch(0.38_0.09_250)]" },
  build: { Icon: Blocks, tile: "bg-[oklch(0.9_0.045_310)] text-[oklch(0.4_0.1_310)]" },
  clash: { Icon: Swords, tile: "bg-[oklch(0.9_0.055_25)] text-[oklch(0.42_0.13_27)]" },
};

const neverChanges = () => () => {};

interface EveningFinderProps {
  /** Where the finder stands, for PostHog: "finder_page", for example. */
  location: string;
  /**
   * Keeps the answers in the page's address, so that they can be shared. Leave it off on a page
   * whose address already means something else, like the home page.
   */
  keepInAddress?: boolean;
}

export function EveningFinder({ location, keepInAddress = false }: EveningFinderProps) {
  // The served page has no answers in it. A shared address fills them in once the page is awake.
  const shared = useSyncExternalStore(
    neverChanges,
    () => (keepInAddress ? window.location.search : ""),
    () => ""
  );
  const [chosen, setChosen] = useState<Answers | null>(null);
  const answers = useMemo(() => chosen ?? answersFromAddress(shared), [chosen, shared]);

  const asked = Object.keys(answers).length;
  const address = answersToAddress(answers);
  const results = useMemo(() => findGames(GAMES, asked > 0 ? answers : EXAMPLE), [answers, asked]);

  const formRef = useRef<HTMLFormElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstPickRef = useRef<HTMLLIElement>(null);
  const hasStarted = useRef(false);

  const update = (next: Answers) => {
    setChosen(next);
    if (keepInAddress) {
      window.history.replaceState(null, "", window.location.pathname + answersToAddress(next));
    }
  };

  const showResults = () => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth" });
    headingRef.current?.focus({ preventScroll: true });
  };

  // The button that was pressed goes away, so the focus moves to the first question.
  const startAgain = () => {
    update({});
    formRef.current?.querySelector("input")?.focus();
  };

  const handleAnswer = (question: QuestionId, answer: string) => {
    const next = { ...answers, [question]: answer };
    update(next);
    if (!hasStarted.current) {
      hasStarted.current = true;
      track("finder_started", { finder_location: location, first_question: question });
    }
    track("finder_answered", { finder_location: location, question, answer, ...describe(next) });
  };

  const handleOpen = (match: Match, method: "finder_pick" | "finder_list", position: number) =>
    track("game_opened", {
      finder_location: location,
      game_name: match.game.name,
      method,
      list_position: position,
      ...describe(answers),
    });

  const handleSource = (game: FinderGame, url: string, clickType: ClickType) =>
    track(
      "external_link_clicked",
      {
        finder_location: location,
        game_name: game.name,
        link_location: "finder",
        link_host: new URL(url).hostname,
        click_type: clickType,
      },
      SEND_NOW
    );

  // Counts results once someone has really had them in view, and not while they are still choosing.
  useEffect(() => {
    const firstPick = firstPickRef.current;
    if (asked === 0 || !firstPick) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (!entry.isIntersecting) return;
        timer = window.setTimeout(() => {
          observer.disconnect();
          track("finder_results_shown", {
            finder_location: location,
            picks: results.picks.map((m) => m.game.name),
            results_count: results.fitCount,
            ...describe(answers),
          });
        }, 1000);
      },
      { threshold: 0.5 }
    );
    observer.observe(firstPick);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [asked, answers, results, location]);

  const [heading, explanation] = resultsHeading(asked, results.fitCount);
  const showsExtras = Boolean(answers.youngest || answers.rules);

  return (
    <div>
      <form
        ref={formRef}
        onSubmit={(event) => event.preventDefault()}
        aria-label="About your table"
        className="rounded-2xl border bg-card p-4 shadow-xs sm:p-6"
      >
        <div className="grid gap-5 lg:grid-cols-3 lg:gap-8">
          {MAIN_QUESTIONS.map(({ id, text, options }) => (
            <Choices
              key={id}
              id={id}
              text={text}
              options={options}
              chosen={answers[id]}
              onChoose={handleAnswer}
              layout={
                id === "evening" ? "grid grid-cols-2 min-[360px]:grid-cols-3" : "grid grid-cols-5"
              }
            />
          ))}
        </div>

        <div className="mt-3 border-t border-border/70 pt-1">
          <details className="group" open={showsExtras || undefined}>
            <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-primary [&::-webkit-details-marker]:hidden">
              <ChevronDown
                className="size-4 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
              Children playing, or new to games?
            </summary>
            <div className="grid gap-5 pb-2 pt-1 sm:grid-cols-2 sm:gap-8 lg:max-w-3xl">
              {EXTRA_QUESTIONS.map(({ id, text, options }) => (
                <Choices
                  key={id}
                  id={id}
                  text={text}
                  options={options}
                  chosen={answers[id]}
                  onChoose={handleAnswer}
                  layout="grid grid-cols-5"
                />
              ))}
            </div>
          </details>
        </div>

        {asked > 0 && (
          <button
            type="button"
            onClick={showResults}
            className="mt-1 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary font-semibold text-primary-foreground lg:hidden"
          >
            See your three games
            <ChevronDown className="size-4" aria-hidden="true" />
          </button>
        )}
      </form>

      <section ref={resultsRef} aria-labelledby={`${location}-results`} className="scroll-mt-4 pt-7">
        <div className="flex items-start justify-between gap-4">
          <div aria-live="polite">
            <h2
              ref={headingRef}
              tabIndex={-1}
              id={`${location}-results`}
              className="font-display text-2xl font-bold tracking-tight outline-none"
            >
              {heading}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">{explanation}</p>
          </div>
          {asked > 0 && (
            <button
              type="button"
              onClick={startAgain}
              className="-mt-1.5 inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-primary"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Start again
            </button>
          )}
        </div>

        <ul className="mt-4 grid gap-4 lg:grid-cols-3">
          {results.picks.map((match, index) => (
            <li key={match.game.name} ref={index === 0 ? firstPickRef : undefined} className="flex">
              <PickCard
                match={match}
                onOpen={() => handleOpen(match, "finder_pick", index + 1)}
                onSource={handleSource}
              />
            </li>
          ))}
        </ul>

        {asked > 0 && (
          // The key folds long lists up again when the answers change.
          <div key={address}>
            <GameList
              title={results.fits.length === 1 ? "One more that fits" : `${results.fits.length} more that fit`}
              matches={results.fits}
              firstPosition={results.picks.length + 1}
              onOpen={(match, position) => handleOpen(match, "finder_list", position)}
              onSource={handleSource}
            />
            <GameList
              title={`${results.unsure.length} more might fit`}
              note="A fact you asked about is missing for these, so we can't say for sure."
              matches={results.unsure}
              firstPosition={results.picks.length + results.fits.length + 1}
              onOpen={(match, position) => handleOpen(match, "finder_list", position)}
              onSource={handleSource}
            />
            <GameList
              title="Close, but not quite"
              matches={results.close}
              firstPosition={
                results.picks.length + results.fits.length + results.unsure.length + 1
              }
              onOpen={(match, position) => handleOpen(match, "finder_list", position)}
              onSource={handleSource}
            />
          </div>
        )}
      </section>
    </div>
  );
}

/** The answers as event properties. All of them are fixed options, never typed text. */
function describe(answers: Answers) {
  return {
    players: answers.players ?? null,
    time: answers.time ?? null,
    evening: answers.evening ?? null,
    youngest: answers.youngest ?? null,
    rules: answers.rules ?? null,
    answers_count: Object.keys(answers).length,
  };
}

function resultsHeading(asked: number, fitCount: number): [string, string] {
  if (asked === 0) {
    return [
      "For example: four people with an hour",
      "Answer a question above and these change to suit your table.",
    ];
  }
  if (fitCount === 0) {
    return [
      "These three come closest",
      "None of our games fits everything you asked for. Each one says where it differs.",
    ];
  }
  if (fitCount < 3) {
    return [
      "Three games to try",
      `Only ${fitCount === 1 ? "one of our games fits" : "two of our games fit"} everything you asked for. The rest of the three come closest.`,
    ];
  }
  if (fitCount === 3) return ["Your three games", "Exactly three of our games fit your table."];
  return ["Your three games", `Picked from the ${fitCount} that fit your table.`];
}

interface ChoicesProps {
  id: QuestionId;
  text: string;
  options: { value: string; label: string }[];
  chosen: string | undefined;
  onChoose: (question: QuestionId, answer: string) => void;
  layout: string;
}

function Choices({ id, text, options, chosen, onChoose, layout }: ChoicesProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-display text-lg font-semibold leading-tight">{text}</legend>
      <div className={cn("gap-1.5", layout)}>
        {options.map(({ value, label }) => (
          <label key={value} className="relative cursor-pointer">
            <input
              type="radio"
              name={id}
              value={value}
              checked={chosen === value}
              onChange={() => onChoose(id, value)}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span className="flex min-h-11 items-center justify-center rounded-lg border border-foreground/20 bg-background px-1 text-center text-xs min-[380px]:text-sm font-medium leading-tight transition-colors hover:border-primary peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function EveningTile({ evening, className }: { evening: Evening; className?: string }) {
  const { Icon, tile } = LOOKS[evening];
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-lg", tile, className)}
      aria-hidden="true"
    >
      <Icon className="size-[55%]" strokeWidth={1.75} />
    </span>
  );
}

function FactLine({ game }: { game: FinderGame }) {
  return (
    <p className="text-sm font-medium tabular-nums text-foreground/85">
      {playersText(game)} · {timeText(game)} · {ageText(game)}
    </p>
  );
}

/** What someone should know before choosing: what it misses, what we can't tell, and whether it is used up. */
function Caveats({ match }: { match: Match }) {
  const { playedOnce } = match.game;
  const caveats = [
    ...match.misses.map((text) => ({ text, Icon: TriangleAlert })),
    ...match.unknowns.map((text) => ({ text, Icon: CircleHelp })),
    ...(playedOnce ? [{ text: playedOnce, Icon: Hourglass }] : []),
  ];
  return caveats.map(({ text, Icon }) => (
    <span key={text} className="flex gap-1.5 text-sm font-medium text-[oklch(0.45_0.11_50)]">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  ));
}

interface PickCardProps {
  match: Match;
  onOpen: () => void;
  onSource: (game: FinderGame, url: string, clickType: ClickType) => void;
}

function PickCard({ match, onOpen, onSource }: PickCardProps) {
  const { game, reasons, evening } = match;
  return (
    <article className="flex w-full flex-col rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex items-center gap-3">
        <EveningTile evening={evening} className="size-12" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            {EVENINGS[evening].label}
          </p>
          <h3 className="font-display text-xl font-bold leading-tight">{game.name}</h3>
        </div>
      </div>
      <div className="mt-3 grow space-y-2">
        <FactLine game={game} />
        <p className="leading-relaxed">{game.line}</p>
        <p className="text-sm leading-relaxed text-foreground/85">
          <strong className="font-semibold">Why this one: </strong>
          {reasons.join(" ")}
        </p>
        <Caveats match={match} />
      </div>
      <Opener
        label="More about this game"
        name={game.name}
        onOpen={onOpen}
        className="mt-2 border-t border-border/70 pt-1 text-sm font-medium text-primary"
      >
        <GameFacts game={game} onSource={onSource} />
      </Opener>
    </article>
  );
}

interface OpenerProps {
  label: ReactNode;
  /** Read out after the label, when the label alone doesn't say which game. */
  name?: string;
  onOpen: () => void;
  className?: string;
  children: ReactNode;
}

function Opener({ label, name, onOpen, className, children }: OpenerProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          if (!isOpen) onOpen();
          setIsOpen(!isOpen);
        }}
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-3 text-left hover:text-primary",
          className
        )}
      >
        <span className="min-w-0 grow">
          {label}
          {name && <span className="sr-only">: {name}</span>}
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 transition-transform", isOpen && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {isOpen && children}
    </div>
  );
}

interface GameFactsProps {
  game: FinderGame;
  onSource: (game: FinderGame, url: string, clickType: ClickType) => void;
}

function GameFacts({ game, onSource }: GameFactsProps) {
  const links = [
    ...game.sources.map((url) => ({ url, text: new URL(url).hostname.replace(/^www\./, "") })),
    ...(game.rulebook ? [{ url: game.rulebook, text: "the rulebook" }] : []),
  ];
  const facts: [string, ReactNode][] = [
    ["Publisher", game.publisher],
    ["Rules", rulesText(game)],
    ["Evening", game.evenings.map((evening) => EVENINGS[evening].label.toLowerCase()).join(", ")],
    ["Features", game.tags.join(", ")],
    [
      "Awards",
      game.awards.length === 0
        ? "none that we know of"
        : game.awards.map((award) => <span key={awardText(award)} className="block">{awardText(award)}</span>),
    ],
    ...(game.note ? [["Good to know", game.note] as [string, ReactNode]] : []),
    [
      "Facts from",
      links.map(({ url, text }, index) => (
        <span key={url}>
          {index > 0 && ", "}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            {...onFollow((clickType) => onSource(game, url, clickType))}
            className="break-words underline underline-offset-2 hover:text-primary"
          >
            {text}
          </a>
        </span>
      )),
    ],
  ];
  return (
    <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 pb-2 pt-1 text-sm">
      {facts.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="min-w-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface GameListProps {
  title: string;
  note?: string;
  matches: Match[];
  firstPosition: number;
  onOpen: (match: Match, position: number) => void;
  onSource: (game: FinderGame, url: string, clickType: ClickType) => void;
}

function GameList({ title, note, matches, firstPosition, onOpen, onSource }: GameListProps) {
  const [showsAll, setShowsAll] = useState(false);
  if (matches.length === 0) return null;

  // Folding away one or two games would hide them for nothing.
  const shown = showsAll || matches.length <= LIST_START + 2 ? matches : matches.slice(0, LIST_START);
  return (
    <section className="mt-9">
      <h3 className="font-display text-xl font-bold tracking-tight">{title}</h3>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      <ul className="mt-3 divide-y divide-border/80 rounded-2xl border bg-card px-4 sm:px-5">
        {shown.map((match, index) => (
          <li key={match.game.name}>
            <Opener
              onOpen={() => onOpen(match, firstPosition + index)}
              className="py-3"
              label={
                <span className="flex gap-3">
                  <EveningTile evening={match.evening} className="mt-0.5 size-9" />
                  <span className="min-w-0 grow space-y-0.5">
                    <span className="block font-display text-lg font-semibold leading-tight">
                      {match.game.name}
                    </span>
                    <span className="block text-sm tabular-nums text-foreground/85">
                      {playersText(match.game)} · {timeText(match.game)} · {ageText(match.game)}
                    </span>
                    <span className="block text-sm text-muted-foreground">{match.game.line}</span>
                  <Caveats match={match} />
                  </span>
                </span>
              }
            >
              <div className="sm:pl-12">
                <GameFacts game={match.game} onSource={onSource} />
              </div>
            </Opener>
          </li>
        ))}
      </ul>
      {shown.length < matches.length && (
        <button
          type="button"
          onClick={() => setShowsAll(true)}
          className="mt-3 min-h-11 w-full rounded-lg border border-foreground/20 bg-card px-4 text-sm font-semibold hover:border-primary hover:text-primary sm:w-auto"
        >
          Show all {matches.length}
        </button>
      )}
    </section>
  );
}
