"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

/** The same event as on the list pages, which send it from the game explorer. */
export function FinderPageView() {
  useEffect(() => {
    posthog.capture("page_viewed", { page: "finder", page_type: "finder" });
  }, []);
  return null;
}
