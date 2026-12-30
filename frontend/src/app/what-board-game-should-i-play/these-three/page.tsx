import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import FINDER_GAMES from "@/data/finder-games.json";
import { FinderLink } from "@/components/finder-link";
import { Caveats, EveningTile, FactLine } from "@/components/finder-parts";
import { GamePageLink } from "@/components/game-page-link";
import { PlainFooter } from "@/components/plain-footer";
import { PlainHeader } from "@/components/plain-header";
import { PageViewed } from "@/components/question-page-tracking";
import {
  answersToAddress,
  EVENINGS,
  gamePage,
  type FinderGame,
} from "@/lib/evening-finder";
import { readSentGames, sentQuery, sentTable, sentTitle, type SentGame } from "@/lib/sent-games";
import { FINDER_PATH, SENT_GAMES_PATH, SITE_URL } from "@/lib/site";

const GAMES = FINDER_GAMES as FinderGame[];

interface SentGamesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function readAddress(searchParams: SentGamesPageProps["searchParams"]) {
  const params = new URLSearchParams();
  for (const [name, values] of Object.entries(await searchParams)) {
    for (const value of [values ?? []].flat()) params.append(name, value);
  }
  return readSentGames(params.toString(), GAMES);
}

export async function generateMetadata(
  { searchParams }: SentGamesPageProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { answers, games } = await readAddress(searchParams);
  const names = games.map(({ match }) => match.game.name);
  if (names.length === 0) return {};
  const inherited = (await parent).openGraph;
  const table = sentTable(answers);
  const title = sentTitle(names);
  const description = `${table ? `Picked for ${table}. ` : ""}Which one would you play? See what each is like.`;
  const query = sentQuery(answers, names);
  return {
    title: { absolute: title },
    description,
    keywords: null,
    // A message between friends, with an address of its own for every three games
    robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
    alternates: { canonical: null },
    openGraph: {
      type: "website",
      siteName: inherited?.siteName,
      locale: inherited?.locale,
      title,
      description,
      url: `${SITE_URL}${SENT_GAMES_PATH}?${query}`,
      images: {
        url: `${SENT_GAMES_PATH}/picture?${query}`,
        width: 1200,
        height: 630,
        alt: title,
      },
    },
  };
}

function SentCard({ number, match }: SentGame) {
  const { game, evening, depth, asAsked, tableNote } = match;
  const link = gamePage(game);
  const why = [asAsked, game.why, tableNote?.isWarning === false && tableNote.text];
  return (
    <article className="flex w-full flex-col rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary font-display text-2xl font-bold text-primary-foreground">
          {number}
        </span>
        <div className="min-w-0 grow">
          <p className="text-xs font-medium text-muted-foreground">
            {EVENINGS[evening].label} · {depth}
          </p>
          <h2 translate="no" className="font-display text-xl font-bold leading-tight">
            {game.name}
          </h2>
        </div>
        <EveningTile evening={evening} className="size-9" />
      </div>
      <div className="mt-3 grow space-y-2">
        <FactLine game={game} />
        <p className="leading-relaxed">{game.line}</p>
        <p className="leading-relaxed">
          <strong className="font-semibold">Why this one: </strong>
          {why.filter(Boolean).join(" ")}
        </p>
        <Caveats match={match} />
      </div>
      {link && (
        <GamePageLink
          name={game.name}
          url={link.url}
          linkText={link.text}
          position={number}
          className="mt-2 inline-flex min-h-11 w-fit items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {link.text}
        </GamePageLink>
      )}
    </article>
  );
}

/** What friends see when someone sends them the finder's three games. */
export default async function SentGamesPage({ searchParams }: SentGamesPageProps) {
  const { answers, games } = await readAddress(searchParams);
  if (games.length === 0) redirect(`${FINDER_PATH}${answersToAddress(answers)}`);
  const table = sentTable(answers);

  return (
    <div className="container mx-auto min-h-screen max-w-6xl px-3.5 py-5 sm:px-6 sm:py-8">
      <PageViewed page="sent-games" totalGames={games.length} />
      <PlainHeader
        crumbs={[{ text: "What should we play?", path: FINDER_PATH }, { text: "Your group’s games" }]}
        h1="Which game should we play?"
        className="mb-5"
      >
        <p className="mt-1.5 max-w-2xl leading-relaxed text-foreground/90">
          {table && <>Picked for {table}. </>}
          <strong className="font-semibold">Reply in your chat with the number you’d play.</strong>
        </p>
      </PlainHeader>

      <main>
        <ul className="grid gap-4 lg:grid-cols-3">
          {games.map((sent) => (
            <li key={sent.number} className="flex">
              <SentCard {...sent} />
            </li>
          ))}
        </ul>

        <p className="mt-5">
          <FinderLink
            location="sent-games"
            answers={answersToAddress(answers)}
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-foreground/20 bg-card px-5 font-semibold hover:border-primary hover:text-primary max-sm:w-full"
          >
            None of these? See what else fits
          </FinderLink>
        </p>
        <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
          An AI collected the facts from publishers and rulebooks. It wrote the descriptions and
          reasons too, partly from what it already knew, so a detail may be wrong. It hasn’t played
          the games.{" "}
          <Link
            href={`${FINDER_PATH}#facts`}
            prefetch={false}
            className="underline underline-offset-2 hover:text-primary"
          >
            Where the facts come from
          </Link>
        </p>
      </main>

      <PlainFooter />
    </div>
  );
}
