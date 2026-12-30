"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { track } from "@/lib/analytics";
import { shuffledIndexes } from "@/lib/first-players";
import { ChangingText } from "./changing-text";

interface StartingRuleProps {
  rules: { game: string; sentence: string }[];
}

/** Shows one playful rule at random, so that a group can settle who starts. None comes twice before all have come. */
export function StartingRule({ rules }: StartingRuleProps) {
  const [shown, setShown] = useState<number>();
  const [upcoming, setUpcoming] = useState<number[]>([]);
  const rule = shown === undefined ? undefined : rules[shown];

  const pick = () => {
    // A new round doesn't begin with the rule that is on the screen
    const [next, ...rest] = upcoming.length
      ? upcoming
      : shuffledIndexes(rules.length).filter((index) => index !== shown);
    setShown(next);
    setUpcoming(rest);
    track("starting_rule_picked", { game_name: rules[next].game });
  };

  return (
    <section
      aria-labelledby="starting-rule"
      className="rounded-xl border bg-card px-4 py-5 text-center shadow-2xs sm:px-6"
    >
      <h2 id="starting-rule" className="text-sm font-medium text-muted-foreground">
        Who starts tonight?
      </h2>
      {/* As high as the longest rule, so that the button stays under the thumb */}
      <div role="status" className="flex min-h-36 flex-col items-center justify-center py-3 max-[359px]:min-h-44 sm:min-h-28">
        <ChangingText
          as="p"
          className="text-balance font-display text-2xl font-bold leading-tight tracking-tight"
        >
          {rule ? rule.sentence : "Let a rulebook decide."}
        </ChangingText>
        {rule && (
          <ChangingText as="p" className="mt-1.5 text-sm text-muted-foreground">
            {`The rule in ${rule.game}`}
          </ChangingText>
        )}
      </div>
      <button
        type="button"
        onClick={pick}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Shuffle className="size-4" aria-hidden="true" />
        <ChangingText>{rule ? "Pick another" : "Pick a rule"}</ChangingText>
      </button>
    </section>
  );
}
