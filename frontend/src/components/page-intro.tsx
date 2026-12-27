"use client";

import { useState } from "react";
import type { OpeningPick } from "@/lib/openings";
import { cn } from "@/lib/utils";
import { OpeningPicks } from "./opening-picks";

interface PageIntroProps {
  /** The games to name first. */
  picks?: OpeningPick[];
  text: string;
}

/**
 * The text under a page's heading. So that the list comes sooner, narrow phones show only the
 * picks at first, or two lines of the text if there are none.
 */
export function PageIntro({ picks = [], text }: PageIntroProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hasPicks = picks.length > 0;

  return (
    <div className="flex items-end gap-2">
      <p
        className={cn(
          "text-sm sm:text-base text-muted-foreground leading-relaxed",
          !isOpen && !hasPicks && "max-[480px]:line-clamp-2"
        )}
      >
        {hasPicks ? (
          <>
            <OpeningPicks picks={picks} />{" "}
            <span className={cn(!isOpen && "max-[480px]:hidden")}>{text}</span>
          </>
        ) : (
          text
        )}
      </p>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Show less about this page" : "Show more about this page"}
        onClick={() => setIsOpen(!isOpen)}
        className="min-[480px]:hidden shrink-0 -my-1 py-1 text-sm leading-relaxed font-medium text-primary underline underline-offset-2"
      >
        {isOpen ? "Less" : "More"}
      </button>
    </div>
  );
}
