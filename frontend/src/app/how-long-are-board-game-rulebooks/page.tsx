import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import RULEBOOKS from "@/data/rulebooks.json";
import { FinderLink } from "@/components/finder-link";
import { JumpLink } from "@/components/jump-link";
import { PlainFooter } from "@/components/plain-footer";
import { PlainHeader } from "@/components/plain-header";
import { PageViewed } from "@/components/question-page-tracking";
import { RulebookChart } from "@/components/rulebook-chart";
import { RulebookTable } from "@/components/rulebook-table";
import { TableFrame } from "@/components/table-frame";
import {
  byPlayingTime,
  median,
  percentText,
  quartiles,
  RULEBOOKS_PATH,
  sortRows,
  toRow,
  wholeMinutes,
  WORDS_PER_MINUTE,
  type Rulebook,
} from "@/lib/rulebooks";
import { FIRST_PLAYERS_PATH } from "@/lib/first-players";
import { OWN_LISTS_PATH } from "@/lib/own-lists";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const ROWS = sortRows((RULEBOOKS as Rulebook[]).map(toRow), "words", true);
const LONGEST = ROWS[0];
const SHORTEST = ROWS[ROWS.length - 1];
const SCANS = ROWS.filter((row) => row.scan).length;

const H1 = "How long are board game rulebooks?";
const TITLE = `How Long Are Board Game Rulebooks? ${ROWS.length} Counted, in Minutes`;
const DESCRIPTION = `How long the rules of ${ROWS.length} board games take to read, next to how long each game takes to play. One chart and one table, from ${SHORTEST.name} to ${LONGEST.name}.`;

const middleMinutes = wholeMinutes(median(ROWS.map((row) => row.readMinutes)));
const [lower, upper] = quartiles(ROWS.map((row) => row.share));
const GROUPS = byPlayingTime(ROWS);
const groupShares = GROUPS.map((group) => group.share).sort((a, b) => a - b);

// Tests fail if these stop being true
const FINDING = `In these ${ROWS.length} rulebooks, the rules typically take about a fifth as long to read as the game takes to play, at the longest time given.`;
const EXCEPTIONS =
  "Only two of these rulebooks take longer to read than a first game takes to play, and both are The Crew.";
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

      <PlainHeader crumbs={[{ text: "Rulebooks" }]} h1={H1}>
        <p className="mt-2 leading-relaxed text-foreground/90">
          {FINDING} The middle half lie between {percentText(lower)} and {percentText(upper)}. From
          quick games to long ones, the median stays between {percentText(groupShares[0])} and{" "}
          {percentText(groupShares[GROUPS.length - 1])}. The median reading time is {middleMinutes}{" "}
          minutes.
        </p>
        <p className="mt-2 leading-relaxed text-foreground/90">
          {EXCEPTIONS} The rules for a first mission of Mission Deep Sea take about{" "}
          {wholeMinutes(DEEP_SEA.readMinutes)} minutes to read, and its rulebook says that the first
          few missions rarely take more than five.
        </p>
        <p className="mt-2 leading-relaxed text-foreground/90">
          An AI counted the words.{" "}
          <JumpLink to="how" className={LINK_STYLE}>
            How this was counted
          </JumpLink>
        </p>
      </PlainHeader>

      <main className="space-y-8">
        <RulebookChart rows={ROWS} summary={`${FINDING} ${EXCEPTIONS}`} />

        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight">Short and long games</h2>
          <TableFrame label="Short and long games" className="mt-3">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Median minutes to read the rulebook, and reading time as a share of playing time, for
                short and for long games
              </caption>
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="py-2.5 pl-3 text-left font-medium group-data-wider:pr-2 sm:pl-4">
                    Game takes
                  </th>
                  <th scope="col" className="py-2.5 pr-2 text-right font-medium sm:pr-4">
                    Games
                  </th>
                  <th scope="col" className="py-2.5 pr-2 text-right font-medium sm:pr-4">
                    Median read
                  </th>
                  <th scope="col" className="py-2.5 pr-3 text-right font-medium sm:pr-4">
                    Median share
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y tabular-nums">
                {GROUPS.map((group) => (
                  <tr key={group.text}>
                    <th scope="row" className="py-2.5 pl-3 text-left font-medium sm:pl-4">
                      {group.text}
                    </th>
                    <td className="py-2.5 pr-2 text-right sm:pr-4">{group.games}</td>
                    <td className="py-2.5 pr-2 text-right font-medium sm:pr-4">
                      {wholeMinutes(group.readMinutes)} min
                    </td>
                    <td className="py-2.5 pr-3 text-right sm:pr-4">{percentText(group.share)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableFrame>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            All {ROWS.length} rulebooks
          </h2>
          <p className="mb-3 mt-2 leading-relaxed text-foreground/90">
            Each game&apos;s name opens the rulebook that was counted. Other editions can be longer or
            shorter.
          </p>
          <RulebookTable rows={ROWS} />
        </section>

        <section id="how" tabIndex={-1} className="scroll-mt-4 space-y-3 outline-none leading-relaxed text-foreground/90">
          <h2 className="font-display text-2xl font-bold tracking-tight">How this was counted</h2>
          <p>
            <strong className="font-semibold">Counted:</strong> what a new group has to read before
            its first standard game. That is the aim, parts, setup, turns, examples and scoring.
          </p>
          <p>
            <strong className="font-semibold">Not counted:</strong> solo games, variants, optional
            help, strategy tips, later missions, summaries, background stories, credits, and words in
            pictures. Lists that explain single cards or tokens are left out if a game usually shows
            only some of them.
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
            the publisher or its distributor. The share uses the longest time given, or a full table
            where the time is for each player. With the shortest time, the rules would typically take
            about a quarter as long. For The Crew it is a first mission, because the rules counted
            are for that one.
          </p>
          <p>
            <strong className="font-semibold">Checks:</strong> the AI counted 65 of the rulebooks a
            second time without seeing its first count. 58 came within 3%, and all but two within 7%.
            The farthest apart were Trickerion and The Crew: The Quest for Planet Nine, at 15%.
            Trickerion&apos;s first count had missed an example, so it is corrected. {SCANS} rulebooks
            are scans, so their counts are less exact.
          </p>
          <p>
            <strong className="font-semibold">Games:</strong> {ROWS.length} from award lists, buying
            guides and this site&apos;s own ranking. They aren&apos;t a sample of all board games.
            Some famous games are missing because their publishers ask robots to stay out, give no
            playing time, or keep part of the first rules in another booklet or on cards.
          </p>
        </section>

        <p className="border-t pt-6 text-lg">
          <FinderLink location="rulebooks_page" className={LINK_STYLE}>
            What board game should I play?
          </FinderLink>
        </p>
        <p className="text-lg">
          <Link href={`${OWN_LISTS_PATH}/rules-in-5-minutes`} prefetch={false} className={LINK_STYLE}>
            Board games with rules you can read in 5 minutes
          </Link>
        </p>
        <p className="text-lg">
          <Link href={FIRST_PLAYERS_PATH} prefetch={false} className={LINK_STYLE}>
            Who goes first in board games?
          </Link>
        </p>
      </main>

      <PlainFooter />
    </div>
  );
}
