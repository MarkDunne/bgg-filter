import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import RULEBOOKS from "@/data/rulebooks.json";
import { FinderLink } from "@/components/finder-link";
import { PageViewed } from "@/components/question-page-tracking";
import { RulebookChart } from "@/components/rulebook-chart";
import { RulebookTable } from "@/components/rulebook-table";
import {
  median,
  percentText,
  RULEBOOKS_PATH,
  sortRows,
  toRow,
  wholeMinutes,
  WORDS_PER_MINUTE,
  type Rulebook,
} from "@/lib/rulebooks";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const ROWS = sortRows((RULEBOOKS as Rulebook[]).map(toRow), "words", true);
const LONGEST = ROWS[0];
const SHORTEST = ROWS[ROWS.length - 1];
const SCANS = ROWS.filter((row) => row.scan).length;

const H1 = "How long are board game rulebooks?";
const TITLE = `How Long Are Board Game Rulebooks? ${ROWS.length} Counted, in Minutes`;
const DESCRIPTION = `How long the rules of ${ROWS.length} board games take to read, next to how long each game takes to play. One chart and one table, from ${SHORTEST.name} to ${LONGEST.name}.`;

const middleMinutes = wholeMinutes(median(ROWS.map((row) => row.readMinutes)));
const middleShare = percentText(median(ROWS.map((row) => row.share)));

// A test fails if this stops being true
const FINDING = `Only two of these ${ROWS.length} rulebooks take longer to read than a first game takes to play, and both are The Crew.`;
const DEEP_SEA = ROWS.find((row) => row.name === "The Crew: Mission Deep Sea")!;

export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const inherited = (await parent).openGraph;
  const url = `${SITE_URL}${RULEBOOKS_PATH}`;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    keywords: null,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: inherited?.siteName,
      locale: inherited?.locale,
      title: H1,
      description: DESCRIPTION,
      url,
    },
  };
}

const breadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
    { "@type": "ListItem", position: 2, name: H1, item: `${SITE_URL}${RULEBOOKS_PATH}` },
  ],
};

const LINK_STYLE = "font-medium text-primary underline underline-offset-2 hover:no-underline";

export default function RulebooksPage() {
  return (
    <div className="container mx-auto min-h-screen max-w-3xl px-3.5 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <PageViewed page="rulebooks" totalGames={ROWS.length} />

      <header className="mb-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link
            href="/"
            prefetch={false} // It would load every game
            className="font-display text-sm font-semibold text-foreground transition-colors hover:text-primary"
          >
            {SITE_NAME}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-medium text-foreground/80">Rulebooks</span>
        </nav>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {H1}
        </h1>
        <p className="mt-2 leading-relaxed text-foreground/90">
          {FINDING} Mission Deep Sea takes about {wholeMinutes(DEEP_SEA.readMinutes)} minutes to read,
          and its rulebook says that the first few missions rarely take more than five.
        </p>
        <p className="mt-2 leading-relaxed text-foreground/90">
          The median reading time is {middleMinutes} minutes, and the median share of the playing time
          is {middleShare}. An AI counted the words.
        </p>
      </header>

      <main className="space-y-8">
        <RulebookChart rows={ROWS} summary={FINDING} />
        <RulebookTable rows={ROWS} />

        <section className="space-y-3 leading-relaxed text-foreground/90">
          <h2 className="font-display text-2xl font-bold tracking-tight">How this was counted</h2>
          <p>
            <strong className="font-semibold">Counted:</strong> what a new group has to read before
            its first standard game. That is the aim, parts, setup, turns, examples and scoring.
          </p>
          <p>
            <strong className="font-semibold">Not counted:</strong> solo games, variants, optional
            help, strategy tips, later missions, summaries, background stories, credits, and words in
            pictures. Lists that explain single cards or tokens are left out if a game usually shows
            only some of them. With all its modes and lists, The Gang would join The Crew: 21 minutes
            to read and 20 to play.
          </p>
          <p>
            <strong className="font-semibold">Reading speed:</strong> {WORDS_PER_MINUTE} words a
            minute, the{" "}
            <a href="https://doi.org/10.1016/j.jml.2019.104047" className={LINK_STYLE}>
              average for adults
            </a>{" "}
            who silently read non-fiction in English. This is one straight read, without setting up the
            game or looking anything up.
          </p>
          <p>
            <strong className="font-semibold">Playing time:</strong> what the rulebook says, or else
            the publisher or its distributor. The share uses the longest time given. For The Crew it
            is a first mission, because the rules counted are for that one.
          </p>
          <p>
            <strong className="font-semibold">Checks:</strong> the AI counted 28 of the rulebooks a
            second time without seeing its first count. 26 came within 3%. The farthest apart was
            The Crew: The Quest for Planet Nine, at 15%. {SCANS} rulebooks are scans, so their
            counts are less exact.
          </p>
          <p>
            <strong className="font-semibold">Games:</strong> {ROWS.length} well-known ones, mostly
            from award lists and buying guides, so the medians don&apos;t speak for all board games.
            Some famous games are missing because their publishers ask robots to stay out, give no
            playing time, or keep part of the first rules on cards.
          </p>
        </section>

        <p className="border-t pt-6 text-lg">
          <FinderLink location="rulebooks_page" className={LINK_STYLE}>
            What board game should I play?
          </FinderLink>
        </p>
      </main>
    </div>
  );
}
