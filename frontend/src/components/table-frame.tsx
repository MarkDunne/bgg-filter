"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The frame around a table of numbers. With large text on a phone the table gets wider than the
 * frame and scrolls in it. Then a line above it says so, its cut edge has a shadow, and the
 * keyboard can reach it. `label` names it for screen readers. In the table, `group-data-wider:`
 * styles this state.
 */
export function TableFrame({
  label,
  hasControls = false,
  className,
  children,
}: {
  label: string;
  /** Buttons or links in the table already let the arrow keys scroll it. */
  hasControls?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [isWider, setIsWider] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { current } = box;
    if (!current) return;
    // A pixel of difference is only rounding
    const observer = new ResizeObserver(() =>
      setIsWider(current.scrollWidth > current.clientWidth + 1)
    );
    observer.observe(current);
    observer.observe(current.firstElementChild!); // The table also grows with the text
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-wider={isWider || undefined}
      className={cn("group overflow-hidden rounded-xl border bg-card shadow-2xs", className)}
    >
      {isWider && (
        <p
          aria-hidden="true" // Screen readers go through the cells, wherever they are
          className="flex items-center gap-2 border-b bg-accent px-3 py-2 text-xs font-medium text-accent-foreground"
        >
          <MoveHorizontal className="size-4 shrink-0" />
          Swipe or scroll sideways for more columns
        </p>
      )}
      <div
        ref={box}
        {...(isWider && { role: "region", "aria-label": label, tabIndex: hasControls ? undefined : 0 })}
        className={cn("overflow-x-auto -outline-offset-2", isWider && "side-shadows")}
      >
        {children}
      </div>
    </div>
  );
}
