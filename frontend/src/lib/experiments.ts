/**
 * A/B tests, by key. `true` shows the test to visitors from the next deploy;
 * `false` gives everyone the normal version. See "A/B tests" in the README.
 */
export const EXPERIMENTS: Record<string, boolean> = {};

export type Variant = "control" | "test";

export const RUNNING = Object.keys(EXPERIMENTS).filter((key) => EXPERIMENTS[key]);

declare global {
  interface Window {
    /** Version of each running test. Unset for robots, and while no test runs. */
    __variants?: Record<string, Variant>;
    /** ID made for a first-time visitor, which PostHog then takes over. */
    __newVisitorId?: string;
    /** Calls the tests off for this page view. Cleared once the page's scripts run. */
    __variantsTimeout?: number;
  }
}

/**
 * Picks this visitor's versions. Runs inline, before the page is drawn, so
 * nothing flickers and nothing waits for PostHog. The choice is worked out from
 * the ID that PostHog already keeps in localStorage, so it stays the same on
 * every visit and stores nothing new.
 *
 * It is sent to the browser as text: it can't use anything outside itself.
 */
export function assignVariants(running: string[], storageKey: string) {
  try {
    // Robots get the normal version: the ones that say so, and the ones whose
    // window fills the whole screen, which the visitor count leaves out too.
    if (
      navigator.webdriver ||
      /bot|crawl|spider|slurp|compatible;|headless|lighthouse|claude-agent|externalhit|externalagent|inspectiontool|googleother|preview|-user\//i.test(
        navigator.userAgent
      ) ||
      window.innerHeight >= window.screen.height
    ) {
      return;
    }

    let id = JSON.parse(window.localStorage.getItem(storageKey) || "{}").distinct_id;
    if (!id) id = window.__newVisitorId = crypto.randomUUID();

    const variants: Record<string, Variant> = {};
    for (const key of running) {
      // FNV-1a, then a final mix so that two tests split visitors independently.
      let hash = 2166136261;
      for (const char of `${key}.${id}`) {
        hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
      }
      hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
      hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
      variants[key] = (hash ^ (hash >>> 16)) & 1 ? "test" : "control";
    }
    window.__variants = variants;
    document.documentElement.dataset.test = running
      .filter((key) => variants[key] === "test")
      .join(" ");

    // On a slow connection, nobody should wait for a version: after 3 seconds
    // everyone gets the normal page, and neither side counts this page view.
    window.__variantsTimeout = window.setTimeout(() => {
      delete window.__variants;
      delete document.documentElement.dataset.test;
    }, 3000);
  } catch {
    // No storage or an old browser: the normal version, left out of the count.
  }
}
