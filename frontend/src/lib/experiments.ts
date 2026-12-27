/**
 * A/B tests, by key. `true` shows the test to visitors from the next deploy;
 * `false` gives everyone the normal version. See "A/B tests" in the README.
 */
export const EXPERIMENTS = {
  "three-questions": false,
} satisfies Record<string, boolean>;

export type ExperimentName = keyof typeof EXPERIMENTS;
export type Variant = "control" | "test";

export const RUNNING = (Object.keys(EXPERIMENTS) as ExperimentName[]).filter(
  (name) => EXPERIMENTS[name]
);

/** The longest that anyone waits for a version, in milliseconds. Then the page stays the normal one. */
export const LONGEST_WAIT = 3000;

declare global {
  interface Window {
    /** Version of each running test. Unset without storage, and once a page is too slow. */
    __variants?: Partial<Record<ExperimentName, Variant>>;
    /** ID made for a first-time visitor, which PostHog then takes over. */
    __newVisitorId?: string;
  }
}

/**
 * Picks this visitor's versions. Runs inline, before the page is drawn, so
 * nothing flickers and nothing waits for PostHog. The choice is worked out from
 * the ID that PostHog already keeps in localStorage, so it stays the same on
 * every visit and stores nothing new. Robots get a version like anyone else:
 * PostHog and the counting query leave them out.
 *
 * It is sent to the browser as text: it can't use anything outside itself.
 */
export function assignVariants(running: ExperimentName[], storageKey: string, longestWait: number) {
  try {
    let id = JSON.parse(window.localStorage.getItem(storageKey) || "{}").distinct_id;
    if (!id) id = window.__newVisitorId = crypto.randomUUID();

    const variants: Window["__variants"] = {};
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

    // On a slow connection, nobody should wait for a version: a page that isn't awake by then stays
    // the normal one, in both groups. A page opened by a click has its own limit, in ExperimentArea.
    const firstPage = window.location.pathname;
    window.setTimeout(() => {
      if (window.location.pathname !== firstPage) return;
      if (!document.querySelector('[data-variant="served"]')) return;
      delete window.__variants;
      delete document.documentElement.dataset.test;
    }, longestWait);
  } catch {
    // No storage or an old browser: the normal version, left out of the count.
  }
}
