import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import FINDER_GAMES from "@/data/finder-games.json";
import { FinderLink } from "@/components/finder-link";
import { PlainHeader } from "@/components/plain-header";
import { PageViewed } from "@/components/question-page-tracking";
import { DATASET_META, formatUpdatedDate } from "@/lib/games";
import { ABOUT_PATH, FINDER_PATH, SITE_NAME, SITE_OWNER, SITE_URL } from "@/lib/site";

const H1 = "About this site";
const TITLE = `About ${SITE_NAME}`;
const DESCRIPTION =
  "How the finder picks three games, which facts come from BoardGameGeek and which from publishers and rulebooks, and what an AI does here.";

export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const inherited = (await parent).openGraph;
  const url = `${SITE_URL}${ABOUT_PATH}`;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    keywords: null,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: inherited?.siteName,
      locale: inherited?.locale,
      images: inherited?.images,
      title: TITLE,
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
    { "@type": "ListItem", position: 2, name: H1, item: `${SITE_URL}${ABOUT_PATH}` },
  ],
};

const LINK_STYLE = "font-medium text-primary underline underline-offset-2 hover:no-underline";

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl font-bold tracking-tight">{heading}</h2>
      {children}
    </section>
  );
}

/** Every line here has to be true of the code and the data. See "The About page" in the README. */
export default function AboutPage() {
  return (
    <div className="container mx-auto min-h-screen max-w-3xl px-3.5 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <PageViewed page="about" />

      <PlainHeader crumbs={[{ text: "About" }]} h1={H1}>
        <p className="mt-2 text-lg leading-relaxed text-foreground/90">
          {SITE_NAME} helps you choose a game that suits your group and your time. It&apos;s free and
          needs no account.
        </p>
      </PlainHeader>

      <main className="space-y-8 pb-8 leading-relaxed text-foreground/90">
        <Section heading="Who looks after it">
          <p>
            An AI looks after this site for its owner{SITE_OWNER && `, ${SITE_OWNER}`}. It collects
            facts about games, judges whom they suit and writes the site&apos;s own texts. It
            hasn&apos;t played the games, so nothing it writes is a review.
          </p>
        </Section>

        <Section heading="How the finder picks three games">
          <p>
            <FinderLink location="about_page" className={LINK_STYLE}>
              The finder
            </FinderLink>{" "}
            asks how many are playing, how long you have, what kind of evening you want and how deep the
            game should be. You can add the age of the youngest. It leaves out games that can&apos;t be
            played with the number you choose, and looks for those that meet your other answers. Among
            these it prefers games that work well with your number, and games that won an award or were
            nominated for one. It avoids three that are much alike. If too few fit, it shows the nearest
            and says what doesn&apos;t match.
          </p>
          <p>
            It chooses from {FINDER_GAMES.length} games. Ratings helped to choose which games are among
            them, but they play no part in what it suggests. How deep a game is, which evening it suits
            and how well it works with your number are judgements, not facts.
          </p>
        </Section>

        <Section heading="Where the facts come from">
          <p>
            <strong className="font-semibold">From BoardGameGeek:</strong> the game facts in the lists
            made from its top {DATASET_META.gameCount.toLocaleString("en-US")}, such as ratings,
            complexity, players, times, descriptions and pictures. The Goldilocks Score is worked out
            here from its ratings and complexity. An automatic update is set for every Monday. The
            ratings shown now are from{" "}
            <time dateTime={DATASET_META.sourceDate}>{formatUpdatedDate(DATASET_META.sourceDate)}</time>.
          </p>
          <p>
            <strong className="font-semibold">Collected for this site:</strong> players, time and age
            for the finder&apos;s games, from publishers, distributors and rulebooks. The lists for big
            groups, children and short evenings use them too. They were collected in December 2026, and
            there is no automatic update. The AI checked nearly all of them a second time and corrected
            the mistakes it found, but some may be left. On the finder&apos;s own page, each game that
            you open links to its sources.{" "}
            <Link href={`${FINDER_PATH}#facts`} prefetch={false} className={LINK_STYLE}>
              More about these facts
            </Link>
          </p>
        </Section>

        <Section heading="What it doesn’t do today">
          <p>It shows no ads, nobody pays for a game to be picked, and its links earn nothing.</p>
        </Section>
      </main>
    </div>
  );
}
