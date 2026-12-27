"use client";

import { ReactNode, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import posthog from "posthog-js";
import { LONGEST_WAIT, type ExperimentName, type Variant } from "@/lib/experiments";
import { HAS_FILTERS } from "@/lib/filter-games";

const neverChanges = () => () => {};

/**
 * This visitor's version of a test, and a record that they saw it. Undefined means the normal
 * version, without that record.
 */
export function useVariant(name: ExperimentName, takesPart = true): Variant | undefined {
  const assigned = useSyncExternalStore(
    neverChanges,
    () => window.__variants?.[name],
    () => undefined
  );
  const variant = takesPart ? assigned : undefined;

  // The version itself is added to every event at capture
  useEffect(() => {
    if (variant) posthog.capture("experiment_viewed", { experiment: name, variant });
  }, [name, variant]);

  return variant;
}

interface ExperimentAreaProps {
  name: ExperimentName;
  control?: ReactNode;
  /** Fetches the test version, so that the page doesn't carry it while no test is running. */
  loadTest: () => Promise<ReactNode>;
  /** What both versions have after that, and the test moves. It stays the same component. */
  children?: ReactNode;
  /**
   * Leaves out visits through a link with filters or a shared list, which ask for exactly that
   * list. They get the normal version and aren't counted.
   */
  skipFilteredLinks?: boolean;
}

/**
 * Put everything that differs or moves inside it: a visitor with the test version doesn't see this
 * area until that version is there, and so never sees the normal one change into it.
 */
export function ExperimentArea({
  name,
  control,
  loadTest,
  children,
  skipFilteredLinks = false,
}: ExperimentAreaProps) {
  // Null for a visit that doesn't take part. Visitors with the normal version fetch the other one
  // too, or a slow connection would leave more people out of the test version than of the normal one.
  const [test, setTest] = useState<ReactNode>();
  useLayoutEffect(() => {
    let isGone = false;
    const isLeftOut = skipFilteredLinks && new RegExp(HAS_FILTERS).test(window.location.search);
    const show = (loaded: ReactNode) => {
      if (!isGone) setTest((current) => (current === undefined ? loaded : current));
    };
    // After a click inside the site, the limit in ExperimentScript has long passed
    const timer = window.setTimeout(show, LONGEST_WAIT, null);
    (isLeftOut ? Promise.resolve(null) : loadTest().catch(() => null)).then(show);
    return () => {
      isGone = true;
      window.clearTimeout(timer);
    };
    // Only when the page opens: later, the address holds the visitor's own filters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const variant = useVariant(name, Boolean(test));
  return (
    <div
      className="contents"
      data-experiment={name}
      data-variant={test === undefined ? "served" : (variant ?? "none")}
    >
      {variant === "test" ? test : control}
      {children}
    </div>
  );
}
