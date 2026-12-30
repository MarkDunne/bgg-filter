"use client";

import { cn } from "@/lib/utils";
import { useDescription } from "@/hooks/use-description";

interface GameDescriptionProps {
  gameId: number;
  maxLength?: number;
  className?: string;
}

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;

/** Needs the game's ID as its key. */
export function GameDescription({ gameId, maxLength = Infinity, className }: GameDescriptionProps) {
  const { state, retry } = useDescription(gameId);

  if (state.status === "ready") {
    if (!state.text) return null;
    return (
      <p
        key="description" // A new element, so that a browser's translator reads it as a new text
        className={cn(
          "text-sm text-muted-foreground leading-relaxed whitespace-pre-line",
          className
        )}
      >
        {truncate(state.text, maxLength)}
      </p>
    );
  }

  return (
    // About as tall as a description, so that little moves when it arrives
    <p key={state.status} className="min-h-28 text-sm text-muted-foreground leading-relaxed">
      {state.status === "loading" ? (
        "Loading the description…"
      ) : (
        <span>
          The description didn’t load.{" "}
          <button
            type="button"
            onClick={retry}
            className="font-medium text-primary underline underline-offset-2 hover:no-underline cursor-pointer"
          >
            Try again
          </button>
        </span>
      )}
    </p>
  );
}
