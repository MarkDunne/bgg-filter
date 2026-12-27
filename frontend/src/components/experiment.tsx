"use client";

import { ReactNode, useEffect, useSyncExternalStore } from "react";
import posthog from "posthog-js";
import { EXPERIMENTS, Variant } from "@/lib/experiments";

const subscribe = () => () => {};

/** This visitor's version of a test. The served page always holds "control". */
export function useVariant(name: string): Variant {
  if (!(name in EXPERIMENTS)) throw new Error(`Unknown experiment: ${name}`);

  const assigned = useSyncExternalStore(
    subscribe,
    () => window.__variants?.[name],
    () => undefined
  );

  // Who saw the test. The version itself is added to every event at capture.
  useEffect(() => {
    if (assigned) posthog.capture("experiment_viewed", { experiment: name, variant: assigned });
  }, [name, assigned]);

  return assigned ?? "control";
}

interface ExperimentProps {
  name: string;
  control: ReactNode;
  test: ReactNode;
}

/**
 * Shows one of two versions. Put everything that differs or moves inside it:
 * a visitor with the test version sees this area blank until the page is ready,
 * and never sees the normal version change into the test one.
 */
export function Experiment({ name, control, test }: ExperimentProps) {
  const variant = useVariant(name);
  return (
    <div className="contents" data-experiment={name} data-variant={variant}>
      {variant === "test" ? test : control}
    </div>
  );
}
