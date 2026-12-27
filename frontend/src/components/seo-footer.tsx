import Link from "next/link";
import {
  PLAYER_PAGES,
  COMPLEXITY_PAGES,
  CATEGORY_PAGES,
  MECHANIC_PAGES,
} from "@/lib/seo-pages";
import { QUESTION_PAGES } from "@/lib/question-pages";
import { DATASET_META, formatUpdatedDate } from "@/lib/games";
import { RULEBOOKS_PATH } from "@/lib/rulebooks";

const FAQ_ITEMS = [
  {
    q: "What is the Goldilocks Score?",
    a: "The Goldilocks Score uses Pareto frontier analysis to balance BoardGameGeek rating against rules complexity. A score of 1 means no other game in the top 1,000 has both a higher rating and lower complexity — it's the best-rated game you can get at that weight. Score 2 is the next best tier after removing Score 1, and so on.",
  },
  {
    q: "Where do the ratings and complexity scores come from?",
    a: "All ratings (Bayesian Geek Rating), complexity weights (1–5 scale), player-count recommendations, categories, and mechanics are sourced from BoardGameGeek and refreshed automatically every week.",
  },
  {
    q: "How should I choose a complexity weight?",
    a: "1.0–2.0 is light and easy to teach in minutes; 2.0–2.75 is medium-light gateway territory; 2.75–3.5 covers deeper strategy games; and 3.5+ is heavy strategy for experienced groups.",
  },
];

/** The served pages score the games within their own list, unlike the home page. */
const LIST_PAGE_SCORES =
  "On this page, the scores are worked out within the page’s own list. So #1 here means that no other game in this list has both a higher rating and lower complexity.";

interface SeoFooterProps {
  includeFaqSchema?: boolean;
  /** True on the pages for a player count, weight, category or mechanic. */
  isListPage?: boolean;
}

export function SeoFooter({ includeFaqSchema = false, isListPage = false }: SeoFooterProps) {
  const faqSchema = includeFaqSchema
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      }
    : null;

  return (
    <footer className="mt-14 pt-10 pb-12 border-t border-border/80 space-y-10">
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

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
                  Best {p.label} Board Games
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
            Popular Categories
          </h3>
          <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
            {CATEGORY_PAGES.slice(0, 14).map((p) => (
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
            Popular Mechanics
          </h3>
          <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
            {MECHANIC_PAGES.slice(0, 14).map((p) => (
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
          <Link href="/" prefetch={false} className="hover:text-foreground transition-colors">
            Find Me a Boardgame
          </Link>
        </p>
      </div>
    </footer>
  );
}
