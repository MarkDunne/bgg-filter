"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { reportPageView } from "@/lib/analytics";

const TITLE_CHECK_MS = 20;
const MAX_TITLE_CHECKS = 50;

/**
 * Tells PostHog about every page after the first. Its own "history_change" setting does so as soon
 * as the address changes, when the document still has the previous page's title.
 */
export function PageViews() {
  const pathname = usePathname();
  const reported = useRef(pathname);

  useEffect(() => {
    if (reported.current === pathname) return;
    reported.current = pathname;

    // The new title can arrive a moment after the page. Until then there is none.
    let timer: number | undefined;
    const reportOnceTitled = (triesLeft: number) => {
      if (document.title || triesLeft === 0) reportPageView();
      else timer = window.setTimeout(reportOnceTitled, TITLE_CHECK_MS, triesLeft - 1);
    };
    reportOnceTitled(MAX_TITLE_CHECKS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
