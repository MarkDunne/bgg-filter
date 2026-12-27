"use client";

import { useEffect } from "react";

/** The names that filtersToSearchParams gives to filters, and the shortlist. */
const HAS_FILTERS =
  "[?&](search|all|show|players|best|time|year|cmin|cmax|rmin|rmax|category|mechanic|like|sort|order|shortlist)=";

/**
 * Someone who opens a link with filters or a shortlist came for that list. This marks the visit
 * before the page is drawn, and the finder then goes above the tables (see `in-data-finder-first`).
 */
export function FinderFirst() {
  // Pages opened from this one start with their tables again
  useEffect(() => () => void delete document.documentElement.dataset.finderFirst, []);

  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `if(/${HAS_FILTERS}/.test(location.search))document.documentElement.dataset.finderFirst=""`,
      }}
    />
  );
}
