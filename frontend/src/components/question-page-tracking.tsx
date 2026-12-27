"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

/** Sends the same page view as the pages with the finder on them. Renders nothing. */
export function PageViewed({ page, totalGames }: { page: string; totalGames: number }) {
  useEffect(() => {
    track("page_viewed", { page, total_games: totalGames });
  }, [page, totalGames]);
  return null;
}
