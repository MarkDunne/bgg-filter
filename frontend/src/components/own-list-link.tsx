"use client";

import Link from "next/link";
import { onFollow, SEND_NOW, track } from "@/lib/analytics";

interface OwnListLinkProps {
  slug: string;
  href: string;
  location: string;
  className?: string;
  children: React.ReactNode;
}

/** Leads to a list on our own facts, and records that it was followed. */
export function OwnListLink({ slug, href, location, className, children }: OwnListLinkProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={className}
      {...onFollow((clickType) =>
        track(
          "own_list_link_clicked",
          { own_list: slug, link_location: location, click_type: clickType },
          SEND_NOW
        )
      )}
    >
      {children}
    </Link>
  );
}
