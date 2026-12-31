import Link from "next/link";
import { VOTE_LIST_PAGES, voteListPath, type VoteListPage } from "@/lib/vote-lists";
import { cn } from "@/lib/utils";
import { NAME_LINE } from "./name-line";

interface VoteListGroupProps {
  players: VoteListPage["players"];
  linkClassName: string;
  listClassName?: string;
  className?: string;
}

/** Links to every list for this many players, under a heading. */
export function VoteListGroup({ players, linkClassName, listClassName, className }: VoteListGroupProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <h3 className="text-sm font-semibold text-foreground">For {players} players</h3>
      <ul className={cn("text-sm", listClassName)}>
        {VOTE_LIST_PAGES.filter((page) => page.players === players).map((page) => (
          <li key={page.slug}>
            <Link href={voteListPath(page)} prefetch={false} className={linkClassName}>
              {page.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SECTION_LINK = cn("inline-block py-1 text-foreground hover:text-primary", NAME_LINE);

/** The same links within the page, where more people see them than at its foot. */
export function VoteListSection() {
  return (
    <nav aria-labelledby="vote-list-links" className="max-w-5xl space-y-4">
      <div className="space-y-1">
        <h2 id="vote-list-links" className="font-display text-2xl font-bold text-foreground">
          Playing with two or four?
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          These lists narrow it down further: by time, by difficulty or by kind of game.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-3 sm:gap-x-6">
        <VoteListGroup
          players={2}
          linkClassName={SECTION_LINK}
          listClassName="sm:columns-2 sm:gap-x-6"
          className="sm:col-span-2"
        />
        <VoteListGroup players={4} linkClassName={SECTION_LINK} />
      </div>
    </nav>
  );
}
