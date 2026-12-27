"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** The text under a page's heading. Narrow phones show two lines of it, so that games come sooner. */
export function PageIntro({ text }: { text: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex items-end gap-2">
      <p
        className={cn(
          "text-sm sm:text-base text-muted-foreground leading-relaxed",
          !isOpen && "max-[480px]:line-clamp-2"
        )}
      >
        {text}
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
