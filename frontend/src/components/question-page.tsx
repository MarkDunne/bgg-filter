import Link from "next/link";
import { RATING_BOUNDS } from "@/lib/games";
import { createDefaultFilters, filtersToSearchParams } from "@/lib/filter-games";
import type { QuestionPage } from "@/lib/question-pages";
import { GameTables, LINK_STYLE, ListSchemas, TextBlocks } from "./list-parts";
import { OpeningPicks } from "./opening-picks";
import { PageHeader } from "./page-header";
import { PageViewed } from "./question-page-tracking";
import { SeoFooter } from "./seo-footer";

function finderAddress(page: QuestionPage): string {
  const defaults = createDefaultFilters(RATING_BOUNDS);
  return `/?${filtersToSearchParams({ ...defaults, ...page.initialFilters }, defaults)}`;
}

export function QuestionPageLayout({ page }: { page: QuestionPage }) {
  return (
    <div className="min-h-screen">
      <ListSchemas path={page.path} name={page.h1} breadcrumbLabel={page.label} list={page.list} />
      <PageViewed page={`${page.group}_${page.slug}`} totalGames={page.list.total} />

      <div className="container mx-auto px-3.5 sm:px-6 py-5 sm:py-8 max-w-[1080px]">
        <PageHeader h1={page.h1} breadcrumbLabel={page.label}>
          <p className="leading-relaxed text-foreground/80">
            <OpeningPicks picks={page.picks} /> {page.intro}
          </p>
          <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{page.howToRead}</p>
        </PageHeader>

        <main className="space-y-12">
          <GameTables list={page.list} comparedWith={page.comparedWith} />
          <p>
            <Link href={finderAddress(page)} prefetch={false} className={LINK_STYLE}>
              {page.finderLinkText}
            </Link>
          </p>

          <TextBlocks heading={page.adviceHeading} blocks={page.advice} />
          <TextBlocks heading="Questions people ask" blocks={page.questions} />

          <nav aria-labelledby="keep-looking" className="space-y-2">
            <h2 id="keep-looking" className="font-display text-2xl font-bold text-foreground">
              Keep looking
            </h2>
            <ul className="space-y-1.5">
              {page.related.map((link) => (
                <li key={link.path}>
                  <Link href={link.path} prefetch={false} className={LINK_STYLE}>
                    {link.text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </main>

        <SeoFooter linksOwnLists />
      </div>
    </div>
  );
}
