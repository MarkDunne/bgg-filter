import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  GameTables,
  LINK_STYLE,
  ListSchemas,
  TextBlocks,
  formatCounts,
} from "@/components/list-parts";
import { NAME_LINE } from "@/components/name-line";
import { OpeningPicks } from "@/components/opening-picks";
import { PageHeader } from "@/components/page-header";
import { PageViewed } from "@/components/question-page-tracking";
import { SeoFooter } from "@/components/seo-footer";
import { BggLink } from "@/components/tracked-links";
import { createDefaultFilters, filtersToSearchParams } from "@/lib/filter-games";
import { ALL_GAMES, RATING_BOUNDS } from "@/lib/games";
import { listPageMetadata } from "@/lib/landing-metadata";
import { BEST_FOR_WEIGHT, COMPLEXITY_SCALE, TOP_GAMES } from "@/lib/question-pages";
import { MECHANIC_PAGES } from "@/lib/seo-pages";
import {
  VOTE_LIST_PAGES,
  buildVoteList,
  findVoteListPage,
  voteListPath,
  type VoteList,
  type VoteListPage,
} from "@/lib/vote-lists";

type Props = { params: Promise<{ slug: string }> };

/** Any other address answers with "not found". */
export const dynamicParams = false;

export function generateStaticParams() {
  return VOTE_LIST_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const page = findVoteListPage((await params).slug);
  return page ? listPageMetadata({ ...page, path: voteListPath(page) }, parent) : {};
}

function finderAddress({ finder }: VoteListPage): string {
  const page = MECHANIC_PAGES.find(({ path }) => path === finder.path);
  const defaults = { ...createDefaultFilters(RATING_BOUNDS), ...page?.initialFilters };
  return `${page?.path ?? "/"}?${filtersToSearchParams({ ...defaults, ...finder.filters }, defaults)}`;
}

/** [1] becomes "1 player", and [1, 2, 6] "1–2 or 6 players". */
const playersText = (counts: number[]) =>
  `${formatCounts(counts).replace(/, (?=[^,]*$)/, " or ")} ${counts.join() === "1" ? "player" : "players"}`;

/** The votes in words, for people who skip tables and for robots that read only text. */
function howPlayersVoted({ what, players, about, leftOut }: VoteListPage, { votes }: VoteList): string {
  return [
    `Among BoardGameGeek’s ${TOP_GAMES}, users voted ${votes.best} ${what} best with ${players} players.`,
    votes.recommended > 0 &&
      (leftOut
        ? `Of the other games with the label “${about?.name}”, they recommend ${votes.recommended} with ${players}, but voted those best with another number.`
        : `They recommend ${votes.recommended} more with ${players}, but voted those best with another number.`),
    votes.notRecommended > 0 &&
      `By BoardGameGeek’s data, another ${votes.notRecommended} can be played with ${players}, but voters don’t recommend it.`,
    "Where a game has several editions or boxes, we usually count one.",
  ]
    .filter(Boolean)
    .join(" ");
}

function NotRecommended({ page, list }: { page: VoteListPage; list: VoteList }) {
  if (list.notRecommended.length === 0) return null;
  return (
    <section className="max-w-3xl space-y-3">
      <h2 className="font-display text-2xl font-bold text-foreground">
        Highly rated, but not with {page.players} players
      </h2>
      <p className="leading-relaxed text-foreground/80">
        BoardGameGeek also lists these for {page.players} players. Its users don’t recommend them that
        way, and voted for other numbers instead.
      </p>
      <ul className="space-y-1.5">
        {list.notRecommended.map(({ id, name, link, bestwith }) => (
          <li key={id}>
            <BggLink
              game={{ id, name, link }}
              location="list"
              translate="no"
              className={`font-medium text-foreground hover:text-primary ${NAME_LINE}`}
            >
              {name}
            </BggLink>
            {bestwith.length > 0 && (
              <span className="text-muted-foreground">: voted best for {playersText(bestwith)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function VoteListRoute({ params }: Props) {
  const page = findVoteListPage((await params).slug);
  if (!page) notFound();

  const path = voteListPath(page);
  const list = buildVoteList(page, ALL_GAMES);
  if (list.list.total === 0) {
    // Stop the build rather than publish an empty page: the live site then stays as it was.
    throw new Error(`No games for ${path}. Check whether BoardGameGeek renamed a label.`);
  }

  return (
    <div className="min-h-screen">
      <ListSchemas path={path} name={page.h1} breadcrumbLabel={page.label} list={list.list} />
      <PageViewed page={`lists_${page.slug}`} totalGames={list.list.total} />

      <div className="container mx-auto px-3.5 sm:px-6 py-5 sm:py-8 max-w-[1080px]">
        <PageHeader h1={page.h1} breadcrumbLabel={page.label}>
          <p className="leading-relaxed text-foreground/80">
            <OpeningPicks picks={list.picks} /> {page.intro}
          </p>
          <p className="leading-relaxed text-foreground/80">{howPlayersVoted(page, list)}</p>
          <p className="pt-1 text-sm leading-relaxed text-muted-foreground">
            {COMPLEXITY_SCALE} {BEST_FOR_WEIGHT}
          </p>
        </PageHeader>

        <main className="space-y-12">
          <GameTables list={list.list} showsRecommended />
          <p>
            <Link href={finderAddress(page)} prefetch={false} className={LINK_STYLE}>
              {page.finder.text}
            </Link>
          </p>

          <NotRecommended page={page} list={list} />
          <TextBlocks heading={page.adviceHeading} blocks={page.advice} />
          <TextBlocks
            heading="Questions people ask"
            blocks={[
              {
                heading: "How is this list made?",
                text: `From votes, not from our opinion. BoardGameGeek’s users vote on how many players each game is best with, and on how many it’s good with. We take its ${TOP_GAMES} games and sort those that fit by rating. ${page.rule} Where a game has several editions or boxes, we usually list one.`,
              },
            ]}
          />

          <nav aria-labelledby="keep-looking" className="space-y-2">
            <h2 id="keep-looking" className="font-display text-2xl font-bold text-foreground">
              Keep looking
            </h2>
            <ul>
              {[
                ...page.related.map((slug) => {
                  const other = findVoteListPage(slug)!;
                  return { path: voteListPath(other), text: other.h1 };
                }),
                ...page.wider,
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    href={link.path}
                    prefetch={false}
                    className={`${LINK_STYLE} inline-flex min-h-11 items-center`}
                  >
                    {link.text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </main>

        <SeoFooter />
      </div>
    </div>
  );
}
