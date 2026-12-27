import { Fragment } from "react";
import type { OpeningPick } from "@/lib/openings";

/** One sentence: "Ark Nova is the best rated, Cascadia is easy to learn, and Harmonies …". */
export function OpeningPicks({ picks }: { picks: OpeningPick[] }) {
  return picks.map(({ name, note, says }, index) => {
    const isLast = index === picks.length - 1;
    return (
      <Fragment key={name}>
        {isLast && index > 0 && "and "}
        <strong className="font-semibold text-foreground">{name}</strong>{" "}
        {note && `(${note}) `}
        {says}
        {isLast ? "." : ", "}
      </Fragment>
    );
  });
}
