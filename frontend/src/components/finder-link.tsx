"use client";

import Link from "next/link";
import { onFollow, SEND_NOW, track } from "@/lib/analytics";
import { FINDER_PATH } from "@/lib/site";

interface FinderLinkProps {
  location: string;
  /** Answers to fill in, from answersToAddress: "?players=8". */
  answers?: string;
  className?: string;
  children: React.ReactNode;
}

/** Leads from another page to the evening finder, and records that it was followed. */
export function FinderLink({ location, answers = "", className, children }: FinderLinkProps) {
  return (
    <Link
      href={`${FINDER_PATH}${answers}`}
      prefetch={false}
      className={className}
      {...onFollow((clickType) =>
        track("finder_link_clicked", { link_location: location, click_type: clickType }, SEND_NOW)
      )}
    >
      {children}
    </Link>
  );
}
