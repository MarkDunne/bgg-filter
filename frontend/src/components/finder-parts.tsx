import {
  Blocks,
  BookOpen,
  CircleHelp,
  Handshake,
  Hourglass,
  LucideIcon,
  PartyPopper,
  Puzzle,
  Swords,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  ageText,
  Evening,
  FinderGame,
  Match,
  playersText,
  timeText,
} from "@/lib/evening-finder";
import { cn } from "@/lib/utils";

/** The parts of a game's card that the finder shares with the page for the friends. */

const LOOKS: Record<Evening, { Icon: LucideIcon; tile: string }> = {
  party: { Icon: PartyPopper, tile: "bg-[oklch(0.9_0.075_75)] text-[oklch(0.38_0.09_60)]" },
  together: { Icon: Handshake, tile: "bg-[oklch(0.9_0.05_150)] text-[oklch(0.36_0.07_150)]" },
  puzzle: { Icon: Puzzle, tile: "bg-[oklch(0.9_0.045_240)] text-[oklch(0.38_0.09_250)]" },
  build: { Icon: Blocks, tile: "bg-[oklch(0.9_0.045_310)] text-[oklch(0.4_0.1_310)]" },
  clash: { Icon: Swords, tile: "bg-[oklch(0.9_0.055_25)] text-[oklch(0.42_0.13_27)]" },
};

export function EveningTile({ evening, className }: { evening: Evening; className?: string }) {
  const { Icon, tile } = LOOKS[evening];
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-lg", tile, className)}
      aria-hidden="true"
    >
      <Icon className="size-[55%]" strokeWidth={1.75} />
    </span>
  );
}

export function FactLine({ game }: { game: FinderGame }) {
  return (
    <p className="text-sm font-medium tabular-nums text-foreground/85">
      {playersText(game)} · {timeText(game)} · {ageText(game)}
    </p>
  );
}

/** What someone should know before choosing: what it misses, what we can't tell, and what it needs. */
export function Caveats({ match }: { match: Match }) {
  const { playedOnce } = match.game;
  const caveats = [
    ...match.misses.map((text) => ({ text, Icon: TriangleAlert })),
    ...match.unknowns.map((text) => ({ text, Icon: CircleHelp })),
    ...(match.tableNote?.isWarning ? [{ text: match.tableNote.text, Icon: Users }] : []),
    ...(match.firstTime ? [{ text: match.firstTime, Icon: BookOpen }] : []),
    ...(playedOnce ? [{ text: playedOnce, Icon: Hourglass }] : []),
  ];
  return caveats.map(({ text, Icon }) => (
    <span key={text} className="flex gap-1.5 text-sm font-medium text-[oklch(0.45_0.11_50)]">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  ));
}
