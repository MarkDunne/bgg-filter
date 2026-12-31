import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ExplorerPageLayout } from "@/components/landing-page";
import { HOME_LIST } from "@/lib/list-guides";
import { TOP_GAMES } from "@/lib/question-pages";
import { FINDER_PATH } from "@/lib/site";

export default function HomePage() {
  return (
    <ExplorerPageLayout
      h1="Find a Board Game That Suits Your Group"
      subtitle={`Choose how many of you there are, how long you have and how complex you like it. You’ll see the best-rated games that fit, from the ${TOP_GAMES} on BoardGameGeek.`}
      introLink={
        // Hidden where the three-questions test puts the finder itself on this page
        <Link
          href={FINDER_PATH}
          prefetch={false}
          className="[[data-test~=three-questions]_&]:hidden flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline sm:text-base"
        >
          Playing soon? Get three games for your table
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      }
      pageName="home"
      canonicalPath="/"
      tableBelow={HOME_LIST}
      voteListsBelow
    />
  );
}
