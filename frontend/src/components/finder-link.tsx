"use client";

import Link from "next/link";
import { onFollow, SEND_NOW, track } from "@/lib/analytics";

/** Leads from another page to the evening finder, and records that it was followed. */
export function FinderLink({ location, className, children }: { location: string; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href="/what-board-game-should-i-play"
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
