import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChangingText } from "./changing-text";

interface SaveButtonProps {
  gameName: string;
  isSaved: boolean;
  onToggle: () => void;
  className?: string;
}

/** Puts a game on the visitor's list for game night, or takes it off. */
export function SaveButton({ gameName, isSaved, onToggle, className }: SaveButtonProps) {
  const label = isSaved ? "Saved for game night" : "Save for game night";
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation(); // A click elsewhere on the table's row opens the game
        onToggle();
      }}
      aria-label={`${label}: ${gameName}`}
      title={isSaved ? "Take it off your list" : undefined}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors hover:text-primary",
        isSaved ? "text-primary" : "text-muted-foreground",
        className
      )}
    >
      <Bookmark className={cn("h-3.5 w-3.5 shrink-0", isSaved && "fill-primary")} aria-hidden="true" />
      <ChangingText>{label}</ChangingText>
    </button>
  );
}
