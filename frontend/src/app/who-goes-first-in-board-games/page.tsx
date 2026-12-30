import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import FINDER_GAMES from "@/data/finder-games.json";
import FIRST_PLAYERS from "@/data/first-players.json";
import { FinderLink } from "@/components/finder-link";
import { JumpLink } from "@/components/jump-link";
import { PlainFooter } from "@/components/plain-footer";
import { PlainHeader } from "@/components/plain-header";
import { PageViewed } from "@/components/question-page-tracking";
import { StartingRule } from "@/components/starting-rule";
import { TableFrame } from "@/components/table-frame";
import {
  asksWhoLast,
  countWays,
  FIRST_PLAYERS_PATH,
  rulebookLink,
  ruleSentence,
  WAYS,
  type FirstPlayerRule,
  type Way,
} from "@/lib/first-players";
import { percentText, RULEBOOKS_PATH } from "@/lib/rulebooks";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const RULES = FIRST_PLAYERS as FirstPlayerRule[];
const COUNTS = countWays(RULES);
const gamesWith = (way: Way) => COUNTS.find((count) => count.way === way)!.games;
const PLAYFUL = RULES.filter((rule) => rule.way === "playful");

/** Games that an eight-year-old can play, by the lowest age on the box. */
const fromAgeEight = new Set(
  FINDER_GAMES.filter((game) => game.age !== null && game.age <= 8).map((game) => game.name)
);
const FROM_AGE_EIGHT = RULES.filter((rule) => fromAgeEight.has(rule.name));
const fromAgeEightWith = (way: Way) => FROM_AGE_EIGHT.filter((rule) => rule.way === way).length;

const H1 = "Who goes first in board games?";
const TITLE = `Who Goes First in Board Games? What ${RULES.length} Rulebooks Say`;
// Tests fail if these stop being true
const FINDING = `Of ${RULES.length} board game rulebooks, ${PLAYFUL.length} give the first turn for something like petting a cat or taking a nap. Only ${gamesWith("youngest")} give it to the youngest.`;
const DESCRIPTION = `${FINDING} All ${PLAYFUL.length} playful rules, and a button that picks one for your table.`;

export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const inherited = (await parent).openGraph;
  const url = `${SITE_URL}${FIRST_PLAYERS_PATH}`;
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
    { "@type": "ListItem", position: 2, name: H1, item: `${SITE_URL}${FIRST_PLAYERS_PATH}` },
  ],
};

const LINK_STYLE = "font-medium text-primary underline underline-offset-2 hover:no-underline";

function RulebookLink({ rule, className }: { rule: FirstPlayerRule; className?: string }) {
  return (
    <a
      translate="no"
      href={rulebookLink(rule)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "underline decoration-border underline-offset-2 hover:text-primary hover:decoration-primary",
        className
      )}
    >
      {rule.shownAs ?? rule.name}
    </a>
  );
}

export default function FirstPlayersPage() {
  return (
    <div className="container mx-auto min-h-screen max-w-3xl px-3.5 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <PageViewed page="starters" totalGames={RULES.length} />

      <PlainHeader crumbs={[{ text: "Who goes first" }]} h1={H1}>
        <p className="mt-2 text-lg leading-relaxed text-foreground/90">
          It depends on the game, so check its rulebook first.{" "}
          <strong className="font-semibold">{FINDING}</strong> The most common
          way is chance, in {gamesWith("chance")}.
        </p>
        <p className="mt-2 leading-relaxed text-foreground/90">
          An AI read the rulebooks, mostly of hobby games.{" "}
          <JumpLink to="how" className={LINK_STYLE}>
            How this was counted
          </JumpLink>
        </p>
      </PlainHeader>

      <main className="space-y-8">
        <StartingRule
          rules={PLAYFUL.map((rule) => ({ game: rule.name, sentence: ruleSentence(rule) }))}
        />

        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight">How rulebooks pick who starts</h2>
          <TableFrame label="How rulebooks pick who starts" className="mt-3">
            <table className="w-full text-sm">
              <caption className="sr-only">
                How {RULES.length} rulebooks pick who starts, with the number of rulebooks and their share
              </caption>
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="py-2.5 pl-3 text-left font-medium sm:pl-4">
                    Who starts
                  </th>
                  <th scope="col" className="py-2.5 pl-2 text-right font-medium">
                    Rulebooks
                  </th>
                  <th scope="col" className="py-2.5 pl-2 pr-3 text-right font-medium sm:pr-4">
                    Share
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums [&_tr:last-child>*]:pb-4">
                {COUNTS.map(({ way, games, share }) => {
                  const isInFinding = way === "playful" || way === "youngest";
                  return (
                    <tr key={way} className="align-top">
                      <th
                        scope="row"
                        className={cn(
                          "w-full py-2 pl-3 text-left sm:pl-4",
                          isInFinding ? "font-semibold" : "font-normal"
                        )}
                      >
                        {WAYS[way]}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-1.5 block h-2 rounded-r-sm",
                            isInFinding ? "bg-primary" : "bg-foreground/25"
                          )}
                          style={{ width: `${(games / COUNTS[0].games) * 100}%` }}
                        />
                      </th>
                      <td className={cn("py-2 pl-2 text-right", isInFinding && "font-semibold")}>
                        {games}
                      </td>
                      <td className={cn("py-2 pl-2 pr-3 text-right sm:pr-4", isInFinding && "font-semibold")}>
                        {percentText(share)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableFrame>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            All {PLAYFUL.length} playful rules
          </h2>
          <p className="leading-relaxed text-foreground/90">
            About one rulebook in five has a rule like these, and {PLAYFUL.filter(asksWhoLast).length}{" "}
            of the {PLAYFUL.length} ask who did something last. The rules are shortened here.
            Each game&apos;s name opens the rulebook that was read. Other editions can have another
            rule: in the 2018 edition of <span translate="no">No Thanks!</span>, the oldest player
            starts.
          </p>
          <div className="overflow-hidden rounded-xl border bg-card shadow-2xs">
            <h3 className="border-b px-3 py-2.5 font-display text-lg font-semibold sm:px-4">Whoever…</h3>
            <ul className="divide-y">
              {PLAYFUL.map((rule) => (
                <li key={rule.name} className="px-3 py-2.5 sm:flex sm:justify-between sm:gap-6 sm:px-4">
                  <span className="block font-medium">{rule.who}</span>
                  <RulebookLink
                    rule={rule}
                    className="inline-block py-0.5 text-sm text-muted-foreground sm:shrink-0 sm:text-right"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" tabIndex={-1} className="scroll-mt-4 outline-none space-y-3 leading-relaxed text-foreground/90">
          <h2 className="font-display text-2xl font-bold tracking-tight">How this was counted</h2>
          <p>
            <strong className="font-semibold">Counted:</strong> how each English rulebook tells a new
            group to choose who takes the first turn of a standard game. Playful means anything about the
            players&apos; lives or looks, except their age. If a book names two ways, the first one
            counts. Six of the {PLAYFUL.length} with a playful rule also allow chance.
          </p>
          <p>
            <strong className="font-semibold">Checks:</strong> the AI did all the reading, and no person
            has checked it. It answered for 143 of the rulebooks twice, the second time without seeing
            its first answers, and 134 of the answers matched. The other nine were settled by the written
            rule for counting. The remaining 31 have one answer. A last look at 33 rulebooks, 30 of them
            drawn at random, found no clear mistake. A later check found one, in Root, which is corrected
            here. There may be a few more.
          </p>
          <p>
            <strong className="font-semibold">Games:</strong> {RULES.length} from award lists, buying
            guides and this site&apos;s own ranking, counted in December 2026. They are mostly hobby
            games, not a sample of all board games. Several big publishers are
            missing because their terms or sites seem to bar programs. Some of the games counted turned
            out later to come from publishers with such terms.
          </p>
          <p>
            <strong className="font-semibold">Other games could give other numbers:</strong> in the 62
            that were read first, which are better known, the youngest starts in 9. In the other 112,
            it&apos;s 4. Of the {FROM_AGE_EIGHT.length} games with an age of 8 or less on the
            box, the youngest starts in {fromAgeEightWith("youngest")}, almost as many as the{" "}
            {fromAgeEightWith("playful")} with a playful rule.
          </p>
          <details className="rounded-xl border bg-card shadow-2xs">
            <summary className="min-h-11 cursor-pointer rounded-xl px-3 py-2.5 font-medium sm:px-4">
              All {RULES.length} games and how they start
            </summary>
            <dl className="space-y-3 px-3 pb-4 text-sm sm:px-4">
              {COUNTS.map(({ way, games }) => (
                <div key={way}>
                  <dt className="font-semibold">
                    {WAYS[way]} ({games})
                  </dt>
                  <dd className="leading-loose text-muted-foreground">
                    {RULES.filter((rule) => rule.way === way)
                      .sort((a, b) => a.name.localeCompare(b.name, "en"))
                      .map((rule, index) => (
                        <span key={rule.name}>
                          {index > 0 && " · "}
                          <RulebookLink rule={rule} />
                        </span>
                      ))}
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        </section>

        <p className="border-t pt-6 text-lg">
          <FinderLink location="starters_page" className={LINK_STYLE}>
            What board game should I play?
          </FinderLink>
        </p>
        <p className="text-lg">
          <Link href={RULEBOOKS_PATH} prefetch={false} className={LINK_STYLE}>
            How long are board game rulebooks?
          </Link>
        </p>
      </main>

      <PlainFooter />
    </div>
  );
}
