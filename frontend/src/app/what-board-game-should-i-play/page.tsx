import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import FINDER_GAMES from "@/data/finder-games.json";
import { EveningFinder } from "@/components/evening-finder";
import { FinderPageView } from "@/components/finder-page-view";
import {
  ageText,
  Answers,
  answersToAddress,
  findGames,
  FinderGame,
  playersText,
  timeText,
} from "@/lib/evening-finder";
import { FINDER_PATH, SITE_NAME, SITE_URL } from "@/lib/site";

const GAMES = FINDER_GAMES as FinderGame[];

/** The advice on what to buy leaves out games that are used up after one play. */
const WORTH_BUYING = GAMES.filter((game) => !game.playedOnce);

const TITLE = "What Board Game Should I Play? 4 Quick Questions";
const DESCRIPTION =
  "Say who is playing, how long you have, what kind of evening you want and how deep a game. Get three board games that fit, and why, for tonight or to buy.";

export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const inherited = (await parent).openGraph;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    keywords: null,
    alternates: { canonical: `${SITE_URL}${FINDER_PATH}` },
    openGraph: {
      type: "website",
      siteName: inherited?.siteName,
      locale: inherited?.locale,
      title: TITLE,
      description: DESCRIPTION,
      url: `${SITE_URL}${FINDER_PATH}`,
    },
  };
}

/** Common tables, answered in the page's own text by the same rules as the finder. */
const TABLES: { title: string; answers: Answers }[] = [
  { title: "A first game to buy, for four", answers: { players: "4", time: "60", depth: "easy" } },
  { title: "Two people with 45 minutes", answers: { players: "2", time: "45" } },
  { title: "Two people on the same side", answers: { players: "2", time: "60", evening: "together" } },
  { title: "A family with an eight-year-old", answers: { players: "4", time: "45", youngest: "8" } },
  { title: "Six people who want to laugh", answers: { players: "6", time: "60", evening: "party" } },
  { title: "Eight people and 20 minutes", answers: { players: "8", time: "20" } },
  {
    title: "Four keen players and a whole evening",
    answers: { players: "4", time: "evening", depth: "deep" },
  },
  { title: "Playing alone for an hour", answers: { players: "1", time: "60" } },
];

const breadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
    {
      "@type": "ListItem",
      position: 2,
      name: "What board game should I play?",
      item: `${SITE_URL}${FINDER_PATH}`,
    },
  ],
};

// Links to the home page aren't prefetched: that would load its 2 MB of game data here.
export default function FinderPage() {
  return (
    <div className="container mx-auto min-h-screen max-w-6xl px-3.5 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <FinderPageView />

      <header className="mb-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link
            href="/"
            prefetch={false}
            className="font-display text-sm font-semibold text-foreground transition-colors hover:text-primary"
          >
            {SITE_NAME}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-medium text-foreground/80">What should we play?</span>
        </nav>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          What board game should I play?
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Tell us about your table and get three games that suit it, with the reasons.
        </p>
      </header>

      <main>
        <noscript>
          <p className="mb-5 rounded-lg border bg-card p-4 leading-relaxed">
            The questions need JavaScript, which is off in your browser. Eight common tables are
            answered below.
          </p>
        </noscript>
        <EveningFinder location="finder_page" keepInAddress />

        <section className="mt-14 border-t pt-10">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            What board game should I buy?
          </h2>
          <div className="mt-2 max-w-2xl space-y-3 leading-relaxed text-foreground/90">
            <p>
              Buy for the table you have most often, not the one you hope to have. Start with how
              many people usually play, because a game that is wrong for your number stays on the
              shelf. Then be honest about time, and leave some for explaining the rules. Last comes
              the mood: whether you want to laugh, think or win.
            </p>
            <p>Here is what the finder suggests for eight common tables.</p>
          </div>

          <div className="mt-7 grid gap-x-10 gap-y-9 md:grid-cols-2">
            {TABLES.map(({ title, answers }) => (
              <section key={title}>
                <h3 className="font-display text-lg font-semibold">{title}</h3>
                <ul className="mt-2 space-y-3">
                  {findGames(WORTH_BUYING, answers).picks.map(({ game }) => (
                    <li key={game.name} className="text-sm leading-relaxed">
                      <strong className="font-semibold">{game.name}</strong>{" "}
                      <span className="text-muted-foreground">
                        ({playersText(game)}, {timeText(game)}, {ageText(game)})
                      </span>
                      <br />
                      {game.line} {game.why}
                    </li>
                  ))}
                </ul>
                <a
                  href={answersToAddress(answers)}
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  See why, and what else fits
                </a>
              </section>
            ))}
          </div>
        </section>

        <section id="facts" className="mt-12 border-t pt-10">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Where these facts come from
          </h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-foreground/90">
            An AI collected the facts from publishers and rulebooks, wrote the descriptions and the
            reasons, and chose how deep each game is and which evening it suits. It hasn&apos;t
            played the games, so these aren&apos;t reviews.
          </p>
          <div className="mt-4 grid gap-x-10 gap-y-5 leading-relaxed text-foreground/90 md:grid-cols-2">
            <p>
              <strong className="font-semibold">Players, time and age</strong> come from each
              game&apos;s publisher or official distributor, or from its rulebook. They were
              collected in December 2026 for {GAMES.length} games, and every game links to its
              sources. A fact that wasn&apos;t found says &ldquo;not known&rdquo;.
            </p>
            <p>
              <strong className="font-semibold">Length of the rules</strong> counts what a new
              group has to read in the English rulebook before its first game, at 238 words a
              minute, the average for adults. It leaves out harder modes, later missions and lists
              to look things up in. It is known for{" "}
              {GAMES.filter((game) => game.ruleWords !== null).length} games so far.
            </p>
            <p>
              <strong className="font-semibold">Descriptions</strong> and{" "}
              <strong className="font-semibold">reasons</strong> were written by the AI from the
              publisher&apos;s page, the rulebook or what it already knew of the game, so a detail
              may be wrong. What suits your number of players, the depth and the kind of evening are
              the AI&apos;s judgement, so your table may see them differently.
            </p>
            <p>
              <strong className="font-semibold">The order</strong> comes from how well a game suits
              your answers and from awards, such as Germany&apos;s Spiel des Jahres and
              France&apos;s As d&apos;Or. Those come from Wikipedia and the American Tabletop
              Awards&apos; own site. There are no ratings here and nobody pays for a place.
              &ldquo;Surprise me&rdquo; adds some luck.
            </p>
          </div>
        </section>
      </main>

      <footer className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t pb-8 pt-2 text-sm text-muted-foreground">
        <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center hover:text-foreground">
          Browse 1,000 games by rating and difficulty
        </Link>
      </footer>
    </div>
  );
}
