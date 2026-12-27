import type { MouseEvent } from "react";
import posthog, { type CaptureOptions, type CaptureResult, type Properties } from "posthog-js";
import { hideSearchInAddresses, searchForEvent } from "./typed-text.ts";

/** "list" is a table of a page made for one question, or of one below the finder. */
export type LinkLocation = "mobile_card" | "detail_card" | "desktop_table" | "shortlist" | "list";
export type ClickType = "left" | "middle";

/**
 * Sends one of our own events. Each also says which page it happened on, and during a search what
 * was searched for, so that we can tell which searches lead to a game. An event about what the list
 * holds has to pass its own `search_query`, because the list follows the address with a delay.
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
export function reportPageView(options?: CaptureOptions) {
  shownShopLinks.clear();
  posthog.capture("$pageview", {}, options);
}

/**
 * Reports a page that the visitor left for another one of ours before its title arrived. By now the
 * document has the next page's address, and maybe its title.
 */
export function reportLeftPageView(address: string) {
  posthog.capture("$pageview", {
    $current_url: address,
    $pathname: new URL(address).pathname,
    has_wrong_title: true,
  });
}

/** PostHog gives every page view the document's title, and can't be told another one. */
export function dropWrongTitle(event: CaptureResult | null): CaptureResult | null {
  if (!event?.properties.has_wrong_title) return event;
  const properties: Properties = { ...event.properties, title: "" };
  delete properties.has_wrong_title;
  return { ...event, properties };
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
