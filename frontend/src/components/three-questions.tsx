"use client";

import type { ReactNode } from "react";
import type { ShortFinder } from "@/lib/evening-finder";
import { FULL_LIST_ID } from "@/lib/site";
import { Experiment } from "./experiment";

interface ThreeQuestionsProps {
  /** Where the finder stands, for PostHog. */
  location: string;
  short: ShortFinder;
  /** The page's list of games. */
  children: ReactNode;
}

/** The A/B test "three-questions": the finder above the list, or only the list. */
export function ThreeQuestions({ location, short, children }: ThreeQuestionsProps) {
  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <Experiment
        name="three-questions"
        skipFilteredLinks
        loadTest={async () => {
          const { EveningFinder } = await import("./evening-finder");
          return <EveningFinder location={location} short={short} />;
        }}
      >
        <div
          id={FULL_LIST_ID}
          role="group"
          aria-label="Full list"
          tabIndex={-1}
          className="scroll-mt-4 outline-none"
        >
          {children}
        </div>
      </Experiment>
    </div>
  );
}
