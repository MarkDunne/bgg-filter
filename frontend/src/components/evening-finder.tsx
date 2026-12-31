"use client";

import {
  ReactNode,
  Suspense,
  memo,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import {
  ArrowDown,
  ChevronDown,
  ChevronRight,
  Dices,
  ExternalLink,
  Pencil,
  RotateCcw,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import FINDER_GAMES from "@/data/finder-games.json";
import { Caveats, EveningTile, FactLine } from "@/components/finder-parts";
import { SendGames } from "@/components/send-games";
import { useGameText } from "@/hooks/use-game-text";
import { usePutAside } from "@/hooks/use-put-aside";
import { ClickType, onFollow, SEND_NOW, track } from "@/lib/analytics";
import {
  ageText,
  Answers,
  answersFromAddress,
  answersText,
  answersToAddress,
  awardText,
  countAnswers,
  DRAWS,
  EVENINGS,
  EXTRA_QUESTIONS,
  findGames,
  findSwaps,
  FinderGame,
  gamePage,
  MAIN_QUESTIONS,
  Match,
  playersText,
  PutAside,
  QuestionId,
  Results,
  rulesText,
  ShortFinder,
  shortQuestions,
  sourceText,
  Swap,
  timeText,
} from "@/lib/evening-finder";
import { FINDER_PATH, FULL_LIST_ID } from "@/lib/site";
import { FOLD_SCRIPT, rememberOpen, startsOnGames } from "@/lib/start-on-games";
import { cn } from "@/lib/utils";
import { ButtonText, ChangingText } from "./changing-text";
import { JumpLink } from "./jump-link";
import { SEE_GAME_STYLE, SeeGameText } from "./see-game-link";

const GAMES = FINDER_GAMES as FinderGame[];

/** Shown before the first answer, so that the page never starts empty. */
const EXAMPLE: Answers = { players: "4", time: "60" };

const LIST_START = 8;
/** How many more each press brings. With few answers, well over a hundred games can fit. */
const LIST_STEP = 20;

const neverChanges = () => () => {};

interface EveningFinderProps {
  /** Where the finder stands, for PostHog: "finder_page", for example. */
  location: string;
  /**
   * Keeps the answers in the page's address, so that they can be shared. Leave it off on a page
   * whose address already means something else, like the home page.
   */
  keepInAddress?: boolean;
  /**
   * With `keepInAddress`: the answers that the server found in the address, as `answersToAddress`
   * writes them. The served page then holds their games, and starts on them (`startsOnGames`).
   */
  served?: string;
  /** Asks fewer questions and shows only the three games, for a page with a list of its own. */
  short?: ShortFinder;
}

/** Reports that someone follows a link from a game. `isCardButton` as in `BggLink`. */
type OnSource = (game: FinderGame, url: string, clickType: ClickType, isCardButton?: true) => void;

declare global {
  interface Window {
    /** There until the finder works. */
    markEarlyTap?: (event: MouseEvent) => void;
  }
}

/**
 * Remembers a tap on "Surprise me again" from before the finder works, and shows it. Goes after
 * FOLD_SCRIPT. React keeps such a tap from everything but the window. If the tap itself makes React
 * start the finder, React also handles it, so the mark waits to see whether it's still needed.
 */
const EARLY_TAP_SCRIPT = `;window.markEarlyTap=e=>{const b=e.target.closest("[data-early]");if(b)setTimeout(()=>{if(window.markEarlyTap)b.dataset.early="tapped"})};addEventListener("click",e=>window.markEarlyTap?.(e),true)`;

const stopMarkingEarlyTaps = () => delete window.markEarlyTap;

const NOTHING: Answers = {};

/** The last answers above each list, by its heading, for visitors who come back from another page. */
const lastAnswers = new Map<string, Answers>();

export function EveningFinder({
  location,
  keepInAddress = false,
  served = "",
  short,
}: EveningFinderProps) {
  // The browser has the last word, because the page for the plain address can stand at a filled-in one.
  const shared = useSyncExternalStore(
    neverChanges,
    () => (keepInAddress ? answersToAddress(answersFromAddress(window.location.search)) : ""),
    () => served
  );
  const [chosen, setChosen] = useState<Answers | null>(
    () => (short && lastAnswers.get(short.heading)) ?? null
  );
  const given = short?.given ?? NOTHING;
  const answers = useMemo(
    () => chosen ?? { ...given, ...answersFromAddress(shared) },
    [chosen, given, shared]
  );

  // The questions are folded away on a visit that starts on the games, until someone opens them.
  const startedOnGames = useSyncExternalStore(
    neverChanges,
    () => served !== "" && startsOnGames(FINDER_PATH),
    () => false
  );
  const [isOpened, setIsOpened] = useState(false);
  const isFolded = startedOnGames && !isOpened;

  // Whoever came to such an address by a click inside the site has the questions open, and keeps them
  // after a reload. Not on the plain address, where this would wipe what Next.js keeps in the history
  // while a page loads.
  useEffect(() => {
    if (served === "" && shared !== "") rememberOpen(true);
  }, [served, shared]);

  const [putAside, setPutAside] = usePutAside();
  /** The game put aside last, until the answers change. Its place in the three offers an undo. */
  const [replaced, setReplaced] = useState<{ game: PutAside; place: number } | null>(null);

  /** The change that brought these answers, until they change again. */
  const [swapped, setSwapped] = useState<{ swap: Swap; before: Answers } | null>(null);

  const asked = countAnswers(answers);
  /** Without what the page itself has answered. */
  const ownCount = asked - countAnswers(given);
  const address = answersToAddress(answers);
  const results = useMemo(
    () => findGames(GAMES, asked > 0 ? answers : EXAMPLE, putAside.map(({ name }) => name)),
    [answers, asked, putAside]
  );
  const swaps = useMemo(
    () =>
      ownCount > 0 && results.fitCount === 0
        ? findSwaps(GAMES, answers, putAside.map(({ name }) => name), given)
        : [],
    [answers, given, ownCount, putAside, results]
  );

  const formRef = useRef<HTMLFormElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const picksRef = useRef<HTMLUListElement>(null);
  const hasStarted = useRef(false);

  const update = (next: Answers) => {
    setChosen(next);
    setReplaced(null);
    setSwapped(null);
    if (short) lastAnswers.set(short.heading, next);
  };

  // The address follows the answers on show, so none can be written over by older ones. When this
  // runs, Next.js has started too. Before that, it would wipe what Next.js keeps in the history.
  const writeAddress = useEffectEvent(() =>
    rememberOpen(!isFolded, window.location.pathname + address)
  );
  useEffect(() => {
    if (keepInAddress && chosen) writeAddress();
  }, [keepInAddress, chosen]);

  const showResults = () => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth" });
    headingRef.current?.focus({ preventScroll: true });
  };

  const unfold = () => {
    flushSync(() => setIsOpened(true));
    rememberOpen(true);
  };

  // The buttons that lead to the questions go away, so the focus moves to the first question.
  const showQuestions = () => {
    unfold();
    formRef.current?.scrollIntoView({ behavior: "smooth" });
    const first = formRef.current?.querySelector("fieldset");
    const answer = first?.querySelector<HTMLElement>("input:checked") ?? first?.querySelector("input");
    answer?.focus({ preventScroll: true });
  };

  const startAgain = () => {
    update(given);
    if (isFolded) unfold();
    formRef.current?.querySelector("input")?.focus();
  };

  const handleAnswer = (question: QuestionId, answer: string) => {
    const next = withAnswer(answers, question, answer);
    flushSync(() => update(next)); // PostHog adds the address to the record, so it has to be there
    trackAnswer(question, answer, next);
  };

  const trackAnswer = (question: QuestionId, answer: string, next: Answers) => {
    if (!hasStarted.current) {
      hasStarted.current = true;
      track("finder_started", { finder_location: location, first_question: question });
    }
    track("finder_answered", { finder_location: location, question, answer, ...describe(next, given) });
  };

  // On a slow connection people answer before the scripts have arrived. The browser marks those
  // answers by itself, and EARLY_TAP_SCRIPT the button for another surprise, but React doesn't hear of them, and would wipe them at the next one. A layout
  // effect takes them over in the same step in which the page starts to work, so that no tap can come
  // in between. An answer that React marked isn't early: on a move from the home page's "?players=4",
  // it draws that 4 here for a moment.
  const takeEarlyAnswers = useEffectEvent(() => {
    const known = answersFromAddress(window.location.search);
    const early = [...(formRef.current?.querySelectorAll<HTMLInputElement>("input:checked") ?? [])]
      .map((input) => ({ question: input.name as QuestionId, answer: input.value }))
      .filter(({ question, answer }) => ![known[question], answers[question]].includes(answer));
    stopMarkingEarlyTaps();
    const again = resultsRef.current?.querySelector<HTMLElement>("[data-early=tapped]");
    if (again) again.dataset.early = "";
    // A new answer to the same question is what they see marked, so it goes before the button
    if (again && !early.some(({ question }) => question === "evening")) {
      early.push({ question: "evening", answer: "any" });
    }
    if (early.length === 0) return;
    const next = early.reduce((all, { question, answer }) => withAnswer(all, question, answer), known);
    update(next);
    early.forEach(({ question, answer }) => trackAnswer(question, answer, next));
  });
  useLayoutEffect(() => {
    if (keepInAddress) takeEarlyAnswers();
  }, [keepInAddress]);

  const handleSwap = (swap: Swap) => {
    flushSync(() => {
      update(swap.answers);
      setSwapped({ swap, before: answers });
    });
    showResults();
    track("finder_answer_swapped", {
      finder_location: location,
      question: swap.question,
      from: answers[swap.question],
      to: swap.answers[swap.question] ?? null,
      results_count: swap.fitCount,
      ...describe(swap.answers, given),
    });
  };

  const undoSwap = (before: Answers) => {
    flushSync(() => update(before));
    showResults();
    track("finder_swap_undone", { finder_location: location, ...describe(before, given) });
  };

  /** Changes the list, then puts the focus back in the three, because the pressed button is gone. */
  const changePutAside = (games: PutAside[], last: typeof replaced, place: number) => {
    flushSync(() => {
      setPutAside(games);
      setReplaced(last);
    });
    const card = picksRef.current?.children[place];
    (card?.querySelector<HTMLElement>("[data-takes-focus]") ?? headingRef.current)?.focus();
  };

  const handlePutAside = (match: Match, why: PutAside["why"], place: number) => {
    const game = { name: match.game.name, why };
    changePutAside([...putAside, game], { game, place }, place);
    track("finder_game_put_aside", {
      finder_location: location,
      game_name: game.name,
      reason: why,
      list_position: place + 1,
      put_aside_count: putAside.length + 1,
      ...describe(answers, given),
    });
  };

  /** Without a name, all games come back. */
  const handleBringBack = (method: "undo" | "list" | "all", name?: string) => {
    const left = name ? putAside.filter((game) => game.name !== name) : [];
    changePutAside(left, null, method === "undo" && replaced ? replaced.place : -1);
    track("finder_game_brought_back", {
      finder_location: location,
      game_name: name ?? null,
      method,
      put_aside_count: left.length,
    });
  };

  const handleOpen = (match: Match, method: "finder_pick" | "finder_list", position: number) =>
    track("game_opened", {
      finder_location: location,
      game_name: match.game.name,
      method,
      list_position: position,
      ...describe(answers, given),
    });

  // `is_game_page` tells going on to a game from looking up a fact about it. A/B tests count the first.
  const handleSource: OnSource = (game, url, clickType, isCardButton) =>
    track(
      "external_link_clicked",
      {
        finder_location: location,
        game_name: game.name,
        link_location: "finder",
        link_host: new URL(url).hostname,
        is_game_page: url === gamePage(game)?.url,
        click_type: clickType,
        is_card_button: isCardButton,
      },
      SEND_NOW
    );

  // Counts results once someone has really had them in view, and not while they are still choosing.
  useEffect(() => {
    const firstPick = picksRef.current?.firstElementChild;
    if (ownCount === 0 || !firstPick) return;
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
            put_aside_count: putAside.length,
            ...describe(answers, given),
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
  }, [ownCount, answers, given, results, putAside, location]);

  const isSurprise = answers.evening === "any";
  const [heading, explanation] = resultsHeading(ownCount, asked, results, isSurprise, swaps);

  return (
    // The script below may have set the attribute already
    <div className="group/finder" data-folded={isFolded ? "" : undefined} suppressHydrationWarning>
      {served !== "" && (
        // Suppressed too: the function's text differs between the server's code and the browser's
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: FOLD_SCRIPT + EARLY_TAP_SCRIPT }}
        />
      )}
      <form
        ref={formRef}
        onSubmit={(event) => event.preventDefault()}
        aria-label="About your table"
        className="scroll-mt-4 rounded-2xl border bg-card p-4 shadow-xs group-data-folded/finder:hidden sm:p-6"
      >
        {short && (
          <div className="mb-3 flex max-[20rem]:flex-wrap items-center justify-between gap-x-4 sm:mb-4">
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              {short.heading}
            </h2>
            <JumpLink
              to={FULL_LIST_ID}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Full list
              <ArrowDown className="size-3.5" aria-hidden="true" />
            </JumpLink>
          </div>
        )}
        <div
          className={cn(
            "grid lg:gap-x-10",
            short ? "gap-4 lg:grid-cols-3" : "gap-5 lg:grid-cols-2"
          )}
        >
          {(short ? shortQuestions(short) : MAIN_QUESTIONS).map(({ id, text, options }) => (
            <Choices
              key={id}
              id={id}
              text={text}
              options={options}
              chosen={answers[id]}
              onChoose={handleAnswer}
              layout={LAYOUTS[id] ?? FIVE_A_LINE}
            />
          ))}
        </div>

        {!short && (
          <div className="mt-3 border-t border-border/70 pt-1">
            <details className="group" open={answers.youngest !== undefined || undefined}>
              <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-primary [&::-webkit-details-marker]:hidden">
                <ChevronDown
                  className="size-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
                Children playing?
              </summary>
              <div className="max-w-md pb-2 pt-1">
                {EXTRA_QUESTIONS.map(({ id, text, options }) => (
                  <Choices
                    key={id}
                    id={id}
                    text={text}
                    options={options}
                    chosen={answers[id]}
                    onChoose={handleAnswer}
                    layout={FIVE_A_LINE}
                  />
                ))}
              </div>
            </details>
          </div>
        )}

        {ownCount > 0 && (
          <button
            type="button"
            onClick={showResults}
            className={cn(
              "flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary font-semibold text-primary-foreground lg:hidden",
              short ? "mt-4" : "mt-1"
            )}
          >
            See your three games
            <ChevronDown className="size-4" aria-hidden="true" />
          </button>
        )}
      </form>

      <section
        ref={resultsRef}
        aria-labelledby={`${location}-results`}
        className="scroll-mt-4 pt-7 group-data-folded/finder:pt-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div aria-live="polite" className="w-min min-w-0 grow">
            <h2
              ref={headingRef}
              tabIndex={-1}
              id={`${location}-results`}
              className="font-display text-2xl font-bold tracking-tight outline-none"
            >
              <ChangingText>{heading}</ChangingText>
            </h2>
            <ChangingText as="p" className="mt-1 text-sm text-muted-foreground sm:text-base">
              {explanation}
            </ChangingText>
            {ownCount > 0 && (
              <ChangingText as="p" className="sr-only">
                {swaps.length > 0
                  ? swaps.map(({ to, picks }) => `${to}: ${picks.join(", ")}`).join(". ")
                  : results.picks.map(({ game }) => game.name).join(", ")}
              </ChangingText>
            )}
          </div>
          {ownCount > 0 && (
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

        {keepInAddress && asked > 0 && (
          // The folded page keeps the button's place free until the button is there
          <div className="relative mt-1 w-fit group-data-folded/finder:mr-26 group-data-folded/finder:flex group-data-folded/finder:min-h-11 group-data-folded/finder:items-center">
            <ChangingText as="p" className="text-sm font-medium sm:text-base">
              {`Your answers: ${answersText(answers)}`}
            </ChangingText>
            {isFolded && (
              <button
                type="button"
                onClick={showQuestions}
                className="absolute inset-y-0 left-full ml-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Change
                <span className="sr-only"> your answers</span>
              </button>
            )}
          </div>
        )}

        {swapped && (
          <div className="mt-1 flex items-center gap-x-4 text-sm sm:text-base">
            <p key={`${swapped.swap.from} ${swapped.swap.to}`}>
              Changed: <strong className="font-semibold">{swapped.swap.to}</strong>
              <span>{` instead of “${swapped.swap.from}”`}</span>
            </p>
            <button
              type="button"
              onClick={() => undoSwap(swapped.before)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
            >
              <Undo2 className="size-3.5" aria-hidden="true" />
              Undo
            </button>
          </div>
        )}

        {swaps.length > 0 && (
          <>
            <Swaps swaps={swaps} onSwap={handleSwap} />
            <ChangingText as="p" className="mt-5 leading-relaxed">
              {nearestText(results)}
            </ChangingText>
          </>
        )}

        {isSurprise && (
          <button
            type="button"
            data-early=""
            suppressHydrationWarning // EARLY_TAP_SCRIPT may have changed it
            onClick={() => handleAnswer("evening", "any")}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-foreground/20 bg-card px-4 text-sm font-semibold hover:border-primary hover:text-primary data-[early=tapped]:border-primary data-[early=tapped]:text-primary"
          >
            <Dices className="size-4" aria-hidden="true" />
            Surprise me again
          </button>
        )}

        <ul ref={picksRef} className="mt-4 grid max-[20rem]:grid-cols-1 gap-4 lg:grid-cols-3">
          {results.picks.map((match, index) => (
            <li key={match.game.name} className="flex">
              <PickCard
                match={match}
                isShort={short !== undefined}
                replaced={replaced?.place === index ? replaced.game : null}
                onUndo={(name) => handleBringBack("undo", name)}
                onPutAside={(why) => handlePutAside(match, why, index)}
                onOpen={() => handleOpen(match, "finder_pick", index + 1)}
                onSource={handleSource}
              />
            </li>
          ))}
        </ul>

        {!short && asked > 0 && answers.players !== "1" && results.picks.length === 3 && (
          <SendGames
            key={results.picks.map(({ game }) => game.name).join()}
            answers={answers}
            games={results.picks.map(({ game }) => game.name)}
          />
        )}

        {putAside.length > 0 && (
          <PutAsideGames
            games={putAside}
            suitable={asked > 0 ? results.asideThatFit : []}
            onBringBack={(name) => handleBringBack("list", name)}
            onBringBackAll={() => handleBringBack("all")}
          />
        )}

        {short && (
          <div className="mt-4 space-y-1.5 text-sm">
            <Link
              href={`${FINDER_PATH}${address}`}
              prefetch={false}
              className="inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
            >
              <ChangingText>
                {asked > 0 && results.fitCount > 3
                  ? `See all ${results.fitCount} that fit, or answer more questions`
                  : "Answer more questions"}
              </ChangingText>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
            <p className="text-muted-foreground">
              An AI collected the facts from publishers and rulebooks. It wrote the descriptions and
              reasons too, partly from what it already knew, so a detail may be wrong. It hasn’t
              played the games.{" "}
              <Link
                href={`${FINDER_PATH}#facts`}
                prefetch={false}
                className="underline underline-offset-2 hover:text-primary"
              >
                Where the facts come from
              </Link>
            </p>
          </div>
        )}

        {!short && asked > 0 && (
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
function describe(answers: Answers, given: Answers) {
  return {
    players: answers.players ?? null,
    time: answers.time ?? null,
    evening: answers.evening ?? null,
    // Not "depth": PostHog knows that name as a number from list_depth_reached, and would read "deep" as empty.
    game_depth: answers.depth ?? null,
    youngest: answers.youngest ?? null,
    answers_count: countAnswers(answers) - countAnswers(given),
  };
}

function withAnswer(answers: Answers, question: QuestionId, answer: string): Answers {
  const next = { ...answers, [question]: answer };
  if (question === "evening") next.draw = answer === "any" ? newDraw(answers.draw) : undefined;
  return next;
}

/** Another surprise than the one on show. */
function newDraw(current = 0): number {
  const step = 1 + Math.floor(Math.random() * (DRAWS - 1));
  return ((current + step - 1) % DRAWS) + 1;
}

function resultsHeading(
  ownCount: number,
  asked: number,
  { picks, fitCount, asideThatFit, isFarOff, suitYoungestCount }: Results,
  isSurprise: boolean,
  swaps: Swap[]
): [string, string] {
  if (asked === 0) {
    return [
      "For example: four people with an hour",
      "Answer a question above and these change to suit your table.",
    ];
  }
  if (picks.length === 0) {
    return ["Nothing left to suggest", "Bring back a game that you put aside to see it here."];
  }
  if (ownCount === 0) {
    // Not "Three games": the page's opening has just named three others, from its list
    return ["For example", "Answer a question above and these change to suit your table."];
  }
  if (swaps.length > 0) {
    return [
      asideThatFit.length > 0 ? "Nothing else fits all of that" : "Nothing fits all of that",
      "Change one answer, and these do.",
    ];
  }
  if (fitCount === 0 && isFarOff && suitYoungestCount > 0) {
    const which = howManyText(suitYoungestCount);
    return [
      "Not quite what you asked for",
      `No game of ours fits it all, but your youngest is old enough for ${which}. Each card says what differs.`,
    ];
  }
  if (fitCount === 0 && isFarOff) {
    return [
      "Nothing of ours comes close",
      "These are the nearest we have, and each one says where it differs.",
    ];
  }
  if (fitCount === 0) {
    return [
      "These come closest",
      "None of our games fits everything you asked for. Each one says where it differs.",
    ];
  }
  if (fitCount < 3) {
    return [
      "Three games to try",
      `Only ${fitCount === 1 ? "one of our games fits" : "two of our games fit"} everything you asked for. ${isFarOff ? "Nothing else of ours comes close, so see where the rest differ." : "The rest of the three come closest."}`,
    ];
  }
  if (isSurprise) return ["Your three surprises", `Drawn from the ${fitCount} that fit your table.`];
  if (fitCount === 3) return ["Your three games", "Exactly three of our games fit your table."];
  return ["Your three games", `Picked from the ${fitCount} that fit your table.`];
}

function howManyText(count: number): string {
  return ["one of these", "two of these", "all three"][count - 1];
}

/** What stands above the nearest games when the visitor could also change an answer. */
function nearestText({ isFarOff, suitYoungestCount }: Results): string {
  if (!isFarOff) return "Or keep your answers. These come closest:";
  return suitYoungestCount > 0
    ? `Or keep your answers. Your youngest is old enough for ${howManyText(suitYoungestCount)}:`
    : "Or keep your answers. These are the nearest:";
}

interface SwapsProps {
  swaps: Swap[];
  onSwap: (swap: Swap) => void;
}

/** One button for each answer that could give way, with the games that it brings. */
function Swaps({ swaps, onSwap }: SwapsProps) {
  return (
    <ul className="mt-3 grid gap-2 lg:grid-cols-2 lg:gap-4">
      {swaps.map((swap) => (
        <li key={`${swap.question} ${swap.to} ${swap.picks.join()}`} className="flex">
          <button
            type="button"
            onClick={() => onSwap(swap)}
            className="flex w-full items-center justify-between gap-3 rounded-lg border border-foreground/20 bg-card px-4 py-2.5 text-left hover:border-primary hover:text-primary"
          >
            <span className="min-w-0">
              <span className="block leading-snug">
                <strong className="font-semibold">{swap.to}</strong> instead
                <span className="sr-only">{` of “${swap.from}”`}</span>
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                {swap.picks.join(", ")}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const LAYOUTS: Partial<Record<QuestionId, string>> = {
  evening: "*:basis-[45%] min-[360px]:*:basis-[30%]",
  depth: "*:basis-[30%]",
};
const FIVE_A_LINE = "*:basis-[17%]";

interface ChoicesProps {
  id: QuestionId;
  text: string;
  options: { value: string; label: string }[];
  chosen: string | undefined;
  onChoose: (question: QuestionId, answer: string) => void;
  /** How wide an answer is at least, before those on a line share what is left of it. */
  layout: string;
}

function Choices({ id, text, options, chosen, onChoose, layout }: ChoicesProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-display text-lg font-semibold leading-tight">{text}</legend>
      {/* With very large text, a longer answer takes more room, and fewer stand on a line */}
      <div className={cn("flex flex-wrap gap-1.5 *:grow", layout)}>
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
            <span className="flex min-h-11 items-center justify-center rounded-lg border border-foreground/20 bg-background px-1 text-center text-xs min-[380px]:text-sm font-medium leading-tight transition-colors hover:border-primary peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface PickCardProps {
  match: Match;
  /** Leaves everything but the essentials for "More about this game". */
  isShort: boolean;
  /** The game that stood here until the visitor put it aside. */
  replaced: PutAside | null;
  onUndo: (name: string) => void;
  onPutAside: (why: PutAside["why"]) => void;
  onOpen: () => void;
  onSource: OnSource;
}

function PickCard(props: PickCardProps) {
  const { match, isShort, replaced, onUndo, onPutAside, onOpen, onSource } = props;
  const { game, asAsked, tableNote, extras, evening, depth } = match;
  const note = tableNote && !tableNote.isWarning ? tableNote.text : null;
  const extrasLine = extras.length > 0 && (
    <ChangingText as="p" className="text-sm leading-relaxed text-muted-foreground">
      {extras.join(" · ")}
    </ChangingText>
  );
  const asideButtons = (
    <div className="mt-3 grid grid-cols-2 gap-1.5">
      {ASIDE_BUTTONS.map(({ why, label }) => (
        <button
          key={why}
          type="button"
          onClick={() => onPutAside(why)}
          className="min-h-11 rounded-lg border border-foreground/20 bg-background px-1 text-sm font-medium hover:border-primary hover:text-primary"
        >
          {label}
          <span className="sr-only">: {game.name}</span>
        </button>
      ))}
    </div>
  );
  // With large text (narrower than 20rem) long words break, or the card would be wider than the screen
  return (
    <article className="flex w-full max-[20rem]:min-w-0 flex-col max-[20rem]:wrap-anywhere rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      {replaced && (
        <div className="-mt-1.5 mb-2 flex items-center justify-between gap-3 border-b border-border/70 pb-1 text-sm text-muted-foreground">
          <p key={replaced.name}>
            Instead of <strong className="font-semibold">{replaced.name}</strong>
          </p>
          <button
            type="button"
            data-takes-focus
            onClick={() => onUndo(replaced.name)}
            className="inline-flex min-h-11 shrink-0 scroll-mt-10 items-center gap-1.5 px-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            <Undo2 className="size-3.5" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <EveningTile evening={evening} className="size-12" />
        <div className="w-min min-w-0 grow">
          <ChangingText as="p" className="text-xs font-medium text-muted-foreground">
            {`${EVENINGS[evening].label} · ${depth}`}
          </ChangingText>
          <h3
            translate="no"
            tabIndex={-1}
            data-takes-focus={replaced ? undefined : true}
            className="scroll-mt-20 break-words font-display text-xl font-bold leading-tight outline-none"
          >
            {isShort ? <GameName game={game} onSource={onSource} /> : game.name}
          </h3>
        </div>
      </div>
      <div className="mt-3 grow space-y-2">
        <FactLine game={game} />
        <p className="leading-relaxed">
          <GameText game={game} part="line" />
        </p>
        <p key={`${asAsked} ${note}`} className="leading-relaxed">
          <strong className="font-semibold">Why this one: </strong>
          {asAsked && <span>{`${asAsked} `}</span>}
          <GameText game={game} part="why" />
          {note && <span>{` ${note}`}</span>}
        </p>
        <Caveats match={match} />
        {!isShort && extrasLine}
      </div>
      {!isShort && asideButtons}
      <Opener
        label="More about this game"
        name={game.name}
        beside={isShort && <SeeGameButton game={game} onSource={onSource} />}
        onOpen={onOpen}
        className="mt-1 pt-1 text-sm font-medium text-primary"
      >
        {isShort && extrasLine}
        <GameFacts match={match} hasOneLink={isShort} onSource={onSource} />
        {isShort && asideButtons}
      </Opener>
    </article>
  );
}

/** As long as most of these texts are, so that little moves when they arrive. */
const PLACEHOLDERS = { line: "typical ".repeat(20), why: "typical ".repeat(16) };

/**
 * A text about a game, or pale lines in its place until it's there. The served page has the texts,
 * and React leaves those alone until then. Only the text itself goes in here: React moves anything
 * over 500 bytes to the end of a long page, where readers without scripts wouldn't find it in place.
 * With `memo`, a served text also stays when the list around it changes.
 */
const GameText = memo(function GameText(props: { game: FinderGame; part: "line" | "why" }) {
  // The words come from the style, so that nobody reads, copies or translates them
  const placeholder = (
    <span
      aria-hidden="true"
      data-words={PLACEHOLDERS[props.part]}
      className="rounded bg-muted text-transparent before:content-[attr(data-words)] forced-colors:invisible"
    />
  );
  return (
    <Suspense fallback={placeholder}>
      <LoadedText {...props} />
    </Suspense>
  );
});

function LoadedText({ game, part }: { game: FinderGame; part: "line" | "why" }) {
  return <span>{useGameText(game, part)}</span>;
}

/**
 * A game's name above a list. As in that list, it's a link in a wide window only, and phones have
 * `SeeGameButton`. An A/B test compares the two, so the same number of clicks has to lead to a game
 * from both.
 */
function GameName({ game, onSource }: Pick<GameFactsProps, "onSource"> & { game: FinderGame }) {
  const page = gamePage(game);
  if (!page) return game.name;
  return (
    <>
      <span className="sm:hidden">{game.name}</span>
      <a
        href={page.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${game.name}: ${page.text}, opens in a new tab`}
        {...onFollow((clickType) => onSource(game, page.url, clickType))}
        className="hover:text-primary max-sm:hidden"
      >
        {game.name}
      </a>
    </>
  );
}

function SeeGameButton({ game, onSource }: Pick<GameFactsProps, "onSource"> & { game: FinderGame }) {
  const page = gamePage(game);
  if (!page) return null;
  const text = page.url === game.rulebook ? "See its rulebook" : "See this game";
  return (
    <a
      href={page.url}
      target="_blank"
      rel="noopener noreferrer"
      {...onFollow((clickType) => onSource(game, page.url, clickType, true))}
      className={cn(SEE_GAME_STYLE, "mt-2 sm:hidden")}
    >
      <SeeGameText gameName={game.name}>
        {page.language ? `${text} (in ${page.language})` : text}
      </SeeGameText>
    </a>
  );
}

const ASIDE_BUTTONS: { why: PutAside["why"]; label: string }[] = [
  { why: "have", label: "We have this one" },
  { why: "no", label: "Not this one" },
];

interface PutAsideGamesProps {
  games: PutAside[];
  /** Names of those that fit the answers in full. */
  suitable: string[];
  onBringBack: (name: string) => void;
  onBringBackAll: () => void;
}

function PutAsideGames({ games, suitable, onBringBack, onBringBackAll }: PutAsideGamesProps) {
  const owned = games.filter(({ why }) => why === "have");
  const ready = owned.map(({ name }) => name).filter((name) => suitable.includes(name));
  const groups = [
    { title: "You have", games: owned },
    { title: "Not for you", games: games.filter(({ why }) => why === "no") },
  ].filter((group) => group.games.length > 0);
  return (
    <section
      aria-label="Games you put aside"
      className="mt-4 rounded-2xl border border-dashed border-foreground/25 p-4 sm:px-5"
    >
      {ready.length > 0 && (
        <p key={ready.join()} className="mb-3 leading-relaxed">
          <strong className="font-semibold">Already yours, and right for this table: </strong>
          <span>{`${ready.join(", ")}.`}</span>
        </p>
      )}
      {groups.map((group) => (
        <div key={group.title} className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <h3 className="mr-1 text-sm font-semibold">{group.title}</h3>
          {group.games.map(({ name }) => (
            <button
              key={name}
              type="button"
              onClick={() => onBringBack(name)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-foreground/20 bg-card px-3.5 text-left text-sm hover:border-primary hover:text-primary"
            >
              <span className="sr-only">Bring back </span>
              <span translate="no" className="pointer-events-none">
                {name}
              </span>
              <Undo2 className="size-3.5 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted-foreground">
        <p>Tap a game to bring it back. This browser remembers the list.</p>
        {games.length > 1 && (
          <button
            type="button"
            onClick={onBringBackAll}
            className="min-h-11 font-medium text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
          >
            Bring all back
          </button>
        )}
      </div>
    </section>
  );
}

interface OpenerProps {
  label: ReactNode;
  /** Read out after the label, when the label alone doesn't say which game. */
  name?: string;
  /** Stands before the button, on the same line if there is room. */
  beside?: ReactNode;
  onOpen: () => void;
  className?: string;
  children: ReactNode;
}

function Opener({ label, name, beside, onOpen, className, children }: OpenerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const button = (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => {
        if (!isOpen) onOpen();
        setIsOpen(!isOpen);
      }}
      className={cn(
        "flex min-h-11 w-full items-center justify-between gap-3 text-left hover:text-primary",
        beside && "w-auto grow",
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
  );
  return (
    <div>
      {beside ? (
        <div className="flex flex-wrap items-center gap-x-4">
          {beside}
          {button}
        </div>
      ) : (
        button
      )}
      {isOpen && children}
    </div>
  );
}

interface GameFactsProps {
  match: Match;
  /** Names the sources without linking to them, and has one link, to the game's page. */
  hasOneLink?: boolean;
  onSource: OnSource;
}

function GameFacts({ match, hasOneLink = false, onSource }: GameFactsProps) {
  const { game, depth, depthSide } = match;
  const page = gamePage(game);
  const rules = rulesText(game);
  const links = [
    ...game.sources.map((url) => ({ url, text: sourceText(url) })),
    ...(game.rulebook ? [{ url: game.rulebook, text: sourceText(game.rulebook, "the rulebook") }] : []),
  ];
  const facts: [string, ReactNode][] = [
    ["Publisher", game.publisher],
    ...(rules ? [["Rules", rules] as [string, ReactNode]] : []),
    ["Depth", depthSide ? `${depth}, ${depthSide}` : depth],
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
      hasOneLink ? links.map(({ text }) => text).join(", ") : links.map(({ url, text }, index) => (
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
    <>
      <dl className="grid grid-cols-[6.5rem_1fr] max-[20rem]:grid-cols-1 gap-x-3 gap-y-1.5 pb-2 pt-1 text-sm">
        {facts.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd key={typeof value === "string" ? value : undefined} className="min-w-0">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {hasOneLink && page && (
        <a
          href={page.url}
          target="_blank"
          rel="noopener noreferrer"
          {...onFollow((clickType) => onSource(game, page.url, clickType))}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          {page.text}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
    </>
  );
}

interface GameListProps {
  title: string;
  note?: string;
  matches: Match[];
  firstPosition: number;
  onOpen: (match: Match, position: number) => void;
  onSource: OnSource;
}

function GameList({ title, note, matches, firstPosition, onOpen, onSource }: GameListProps) {
  const [limit, setLimit] = useState(LIST_START);
  const listRef = useRef<HTMLUListElement>(null);
  if (matches.length === 0) return null;

  // Folding away one or two games would hide them for nothing.
  const shown = matches.length <= limit + 2 ? matches : matches.slice(0, limit);
  const left = matches.length - shown.length;

  const showMore = () => {
    flushSync(() => setLimit(limit + LIST_STEP));
    // Keyboard and screen reader users go on from the first new game
    listRef.current?.children[shown.length]?.querySelector("button")?.focus({ preventScroll: true });
  };

  return (
    <section className="mt-9">
      <ChangingText as="h3" className="font-display text-xl font-bold tracking-tight">
        {title}
      </ChangingText>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      <ul ref={listRef} className="mt-3 divide-y divide-border/80 rounded-2xl border bg-card px-4 sm:px-5">
        {shown.map((match, index) => (
          <li key={match.game.name}>
            <Opener
              onOpen={() => onOpen(match, firstPosition + index)}
              className="py-3"
              label={
                <span className="flex gap-3">
                  <EveningTile evening={match.evening} className="mt-0.5 size-9 max-[16rem]:hidden" />
                  <span className="min-w-0 grow space-y-0.5">
                    <span
                      translate="no"
                      className="block font-display text-lg font-semibold leading-tight"
                    >
                      {match.game.name}
                    </span>
                    <span className="block text-sm tabular-nums text-foreground/85">
                      {playersText(match.game)} · {timeText(match.game)} · {ageText(match.game)}
                    </span>
                    {/* React drops a tap on a text that is still to come, so taps go through it to the button */}
                    <span className="pointer-events-none block text-sm text-muted-foreground">
                      <GameText game={match.game} part="line" />
                    </span>
                    <Caveats match={match} />
                  </span>
                </span>
              }
            >
              <div className="sm:pl-12">
                <GameFacts match={match} onSource={onSource} />
              </div>
            </Opener>
          </li>
        ))}
      </ul>
      {left > 0 && (
        <button
          type="button"
          onClick={showMore}
          className="mt-3 min-h-11 w-full rounded-lg border border-foreground/20 bg-card px-4 text-sm font-semibold hover:border-primary hover:text-primary sm:w-auto"
        >
          <ButtonText>{`Show ${left <= LIST_STEP + 2 ? left : LIST_STEP} more`}</ButtonText>
        </button>
      )}
    </section>
  );
}
