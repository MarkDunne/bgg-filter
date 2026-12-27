import type { MouseEvent } from "react";
import posthog, { type CaptureOptions, type CaptureResult, type Properties } from "posthog-js";
import { hideSearchInAddresses, searchForEvent } from "./typed-text.ts";

/** "list" is a table of a page made for one question, or of one below the finder. */
export type LinkLocation = "mobile_card" | "detail_card" | "desktop_table" | "shortlist" | "list";
export type ClickType = "left" | "middle";

/**
 * Sends one of our own events. Each also says which page it happened on, and during a search what
 * was searched for, so that we can tell which searches lead to a game.
 */
export function track(event: string, properties: Properties = {}, options?: CaptureOptions) {
  const search = new URLSearchParams(window.location.search).get("search") ?? "";
  posthog.capture(
    event,
    { page_path: window.location.pathname, search_query: searchForEvent(search), ...properties },
    options
  );
}

/** For a click that may close or freeze the page, as links do on phones. Skips PostHog's 3-second batch. */
export const SEND_NOW: CaptureOptions = { send_instantly: true };

/** Reports a link that is followed. A middle click fires onAuxClick and never onClick. */
export function onFollow(report: (clickType: ClickType) => void) {
  const handleClick = (event: MouseEvent) => {
    event.stopPropagation();
    if (event.button === 0) report("left");
    if (event.button === 1) report("middle");
  };
  return { onClick: handleClick, onAuxClick: handleClick };
}

const shownShopLinks = new Set<string>();

/** Reports that the visitor moved to another page, once its address and title are in place. */
export function reportPageView() {
  shownShopLinks.clear();
  posthog.capture("$pageview");
}

/** Reports a shop link that was really seen, once per game, shop and page view. */
export function reportShopLinkShown(gameId: number, shop: string, location: LinkLocation) {
  const key = `${gameId}.${shop}`;
  if (shownShopLinks.has(key)) return;
  shownShopLinks.add(key);
  track("shop_link_shown", { game_id: gameId, shop, link_location: location });
}

/**
 * PostHog adds the page's address to everything it sends, and ours holds the search as it was
 * typed. Events have their own cleaned `search_query`, so the address goes without it.
 */
export function hideTypedSearch(event: CaptureResult | null): CaptureResult | null {
  if (!event || event.event === "$snapshot") return event; // Replays use session_recording's masking
  const clean = <T>(value: T): T =>
    value && (JSON.parse(hideSearchInAddresses(JSON.stringify(value))) as T);
  return {
    ...event,
    properties: clean(event.properties),
    $set: clean(event.$set),
    $set_once: clean(event.$set_once),
  };
}
