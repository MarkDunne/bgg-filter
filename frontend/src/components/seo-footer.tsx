import Link from "next/link";
import {
  PLAYER_PAGES,
  COMPLEXITY_PAGES,
  CATEGORY_PAGES,
  MECHANIC_PAGES,
} from "@/lib/seo-pages";
import { QUESTION_PAGES, TOP_GAMES } from "@/lib/question-pages";
import { DATASET_META, formatUpdatedDate } from "@/lib/games";
import { OWN_LIST_PAGES, OWN_LIST_TOPICS, ownListPath, type OwnListTopic } from "@/lib/own-lists";
import { FIRST_PLAYERS_PATH } from "@/lib/first-players";
import { RULEBOOKS_PATH } from "@/lib/rulebooks";
import { SHORT_FINDERS } from "@/lib/evening-finder";
import { VOTE_LIST_PAGES, voteListPath, type VoteListPage } from "@/lib/vote-lists";
import { AboutLink, PrivacyLink } from "./about-link";
import { FinderLink } from "./finder-link";
import { OwnListLink } from "./own-list-link";

const FAQ_ITEMS = [
  {
    q: "What is the Goldilocks Score?",
    a: `The Goldilocks Score uses Pareto frontier analysis to balance BoardGameGeek rating against rules complexity. A score of 1 means no other game in the ${TOP_GAMES} has both a higher rating and lower complexity — it's the best-rated game you can get at that weight. Score 2 is the next best tier after removing Score 1, and so on.`,
  },
  {
    q: "Where do the ratings and complexity scores come from?",
    a: `All ratings (Bayesian Geek Rating), complexity weights (1–5 scale), player-count recommendations, categories, and mechanics are sourced from BoardGameGeek. Last updated ${formatUpdatedDate(DATASET_META.sourceDate)}.`,
  },
  {
    q: "How should I choose a complexity weight?",
    a: "1.0–2.0 is light and easy to teach in minutes; 2.0–2.75 is medium-light gateway territory; 2.75–3.5 covers deeper strategy games; and 3.5+ is heavy strategy for experienced groups.",
  },
];

/** The served pages score the games within their own list, unlike the home page. */
const LIST_PAGE_SCORES =
  "On this page, the scores are worked out within the page’s own list. So #1 here means that no other game in this list has both a higher rating and lower complexity.";

/** In the records, tells these links from those elsewhere on the site. */
const FOOT = "list_foot";
const FOOT_LINK = "inline-block py-1 text-foreground/80 hover:text-primary transition-colors";

interface OwnListLinksProps {
  /** Not on the pages of the A/B test three-questions, where only one version would have two of them. */
  linksFinder: boolean;
  /** The lists for as many players as the page is about. */
  voteLists: VoteListPage[];
}

/** The finder and the lists on our own facts, by topic. */
function OwnListLinks({ linksFinder, voteLists }: OwnListLinksProps) {
  return (
    <nav aria-labelledby="own-list-links" className="space-y-4 pt-6 border-t border-border/60">
      <div className="space-y-1">
        <h2 id="own-list-links" className="font-display font-semibold text-base text-foreground">
          Planning a game night?
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {linksFinder ? (
            <>
              Answer a few questions and{" "}
              <FinderLink
                location={FOOT}
                className="font-medium text-primary underline underline-offset-2 hover:no-underline"
              >
                get three games for your table
              </FinderLink>
              , or start with a list.
            </>
          ) : (
            "Start with a list that suits your table."
          )}
        </p>
      </div>
      {voteLists.length > 0 && (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">For {voteLists[0].players} players</h3>
          <ul className="grid gap-x-3 text-sm sm:grid-cols-3 sm:gap-x-6">
            {voteLists.map((page) => (
              <li key={page.slug}>
                <Link href={voteListPath(page)} prefetch={false} className={FOOT_LINK}>
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-6">
        {(Object.keys(OWN_LIST_TOPICS) as OwnListTopic[]).map((topic) => (
          <div key={topic} className="space-y-1 last:col-span-2 sm:last:col-span-1">
            <h3 className="text-sm font-semibold text-foreground">{OWN_LIST_TOPICS[topic]}</h3>
            <ul className="text-sm">
              {OWN_LIST_PAGES.filter((page) => page.topic === topic).map((page) => (
                <li key={page.slug}>
                  <OwnListLink slug={page.slug} href={ownListPath(page)} location={FOOT} className={FOOT_LINK}>
                    {page.label}
                  </OwnListLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

interface SeoFooterProps {
  /** True on the pages for a player count, weight, category or mechanic. */
  isListPage?: boolean;
  /** Given by the pages with a finder on them. */
  path?: string;
}

export function SeoFooter({ isListPage = false, path = "" }: SeoFooterProps) {
  return (
    <footer className="mt-14 pt-10 pb-12 border-t border-border/80 space-y-10">
      {/* FAQ / Guide Section */}
      <section aria-label="How the Goldilocks Score works" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {FAQ_ITEMS.map((item, index) => (
          <div key={item.q} className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-foreground">{item.q}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
            {index === 0 && isListPage && (
              <p className="text-sm text-muted-foreground leading-relaxed">{LIST_PAGE_SCORES}</p>
            )}
          </div>
        ))}
      </section>

      <OwnListLinks
        linksFinder={!(path in SHORT_FINDERS)}
        voteLists={VOTE_LIST_PAGES.filter(({ players }) => path === `/players/${players}-players`)}
      />

      {/* Curated Browse Links for Users & Crawlers */}
      <nav aria-label="Browse board games by filter" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 pt-6 border-t border-border/60">
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Popular Questions
          </h3>
          <ul className="space-y-1.5 text-sm">
            {QUESTION_PAGES.map((p) => (
              <li key={p.path}>
                <Link href={p.path} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                  {p.h1}
                </Link>
              </li>
            ))}
            <li>
              <Link href={RULEBOOKS_PATH} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                How Long Are Board Game Rulebooks?
              </Link>
            </li>
            <li>
              <Link href={FIRST_PLAYERS_PATH} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                Who Goes First in Board Games?
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            By Player Count
          </h3>
          <ul className="space-y-1.5 text-sm">
            {PLAYER_PAGES.map((p) => (
              <li key={p.path}>
                <Link href={p.path} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                  {p.h1}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            By Complexity
          </h3>
          <ul className="space-y-1.5 text-sm">
            {COMPLEXITY_PAGES.map((p) => (
              <li key={p.path}>
                <Link href={p.path} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Categories
          </h3>
          <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
            {CATEGORY_PAGES.map((p) => (
              <li key={p.path}>
                <Link href={p.path} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Mechanics
          </h3>
          <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
            {MECHANIC_PAGES.map((p) => (
              <li key={p.path}>
                <Link href={p.path} prefetch={false} className="text-foreground/80 hover:text-primary transition-colors">
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border/50 text-xs text-muted-foreground">
        <p>
          Data sourced from{" "}
          <a
            href="https://boardgamegeek.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            BoardGameGeek
          </a>
          {" · "}Updated {formatUpdatedDate(DATASET_META.sourceDate)}
        </p>
        <p>
          <AboutLink className="inline-block py-1 hover:text-foreground transition-colors" />
          {" · "}
          <PrivacyLink className="inline-block py-1 hover:text-foreground transition-colors" />
          {" · "}
          <Link href="/" prefetch={false} className="hover:text-foreground transition-colors">
            Find Me a Boardgame
          </Link>
        </p>
      </div>
    </footer>
  );
}
