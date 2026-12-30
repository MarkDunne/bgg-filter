import { ExternalLink } from "lucide-react";

/**
 * The button that leads to a game from its card on a phone, without opening the card first. The
 * lists and the picks above them share it: an A/B test compares the two, so a game has to be the
 * same number of taps away in both.
 */
export const SEE_GAME_STYLE =
  "relative inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-foreground/20 bg-background px-3 py-1 text-xs font-semibold text-foreground/85 active:border-primary active:text-primary " +
  // Easier to hit than it looks
  "after:absolute after:-inset-y-1.5 after:inset-x-0";

interface SeeGameTextProps {
  gameName: string;
  children?: string;
}

export function SeeGameText({ gameName, children = "See this game" }: SeeGameTextProps) {
  return (
    <>
      <span>
        {children}
        <span className="sr-only">
          : <span translate="no">{gameName}</span>, opens in a new tab
        </span>
      </span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </>
  );
}
