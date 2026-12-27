"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { SEND_NOW, reportLeftPageView, reportPageView } from "@/lib/analytics";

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
    const address = window.location.href;
    let isWaiting = true;
    let timer: number | undefined;
    const stopWaiting = () => {
      isWaiting = false;
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", reportNow);
      document.removeEventListener("visibilitychange", reportIfHidden);
    };
    const reportNow = () => {
      stopWaiting();
      reportPageView(SEND_NOW);
    };
    // A phone can close a page in the background without a word
    const reportIfHidden = () => {
      if (document.visibilityState === "hidden") reportNow();
    };
    const reportOnceTitled = (triesLeft: number) => {
      if (document.title || triesLeft === 0) {
        stopWaiting();
        reportPageView();
      } else {
        timer = window.setTimeout(reportOnceTitled, TITLE_CHECK_MS, triesLeft - 1);
      }
    };
    window.addEventListener("pagehide", reportNow);
    document.addEventListener("visibilitychange", reportIfHidden);
    reportOnceTitled(MAX_TITLE_CHECKS);
    return () => {
      if (!isWaiting) return;
      stopWaiting();
      reportLeftPageView(address);
    };
  }, [pathname]);

  return null;
}
