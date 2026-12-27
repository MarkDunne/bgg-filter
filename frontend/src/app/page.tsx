import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ExplorerPageLayout } from "@/components/landing-page";
import { FINDER_PATH } from "@/lib/site";

export default function HomePage() {
  return (
    <ExplorerPageLayout
      h1="Find the best board game for your complexity"
      subtitle={
        <>
          The Goldilocks Score uses Pareto analysis on BoardGameGeek&apos;s top 1,000 games to
          find the highest-rated titles at every rules weight. A score of #1 means no game is both
          better-rated and easier to learn.
          <Link
            href={FINDER_PATH}
            prefetch={false}
            className="flex min-h-11 w-fit items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            Playing soon? Get three games for your table
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </>
      }
      pageName="home"
      canonicalPath="/"
      includeFaqSchema
    />
  );
}
