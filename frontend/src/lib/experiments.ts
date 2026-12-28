/**
 * A/B tests, by key. `true` shows the test to visitors from the next deploy;
 * `false` gives everyone the normal version. See "A/B tests" in the README.
 */
export const EXPERIMENTS = {
  "three-questions": true,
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
  }
}

/**
 * Picks this visitor's versions. Runs inline, before the page is drawn, so
 * nothing flickers and nothing waits for PostHog. A version is drawn by lot on
 * the first visit, and the browser keeps that one word, so it stays the same on
 * every visit. It says nothing about the visitor. Robots get a version like
 * anyone else: PostHog and the counting query leave them out.
 *
 * It is sent to the browser as text: it can't use anything outside itself.
 */
export function assignVariants(
  running: ExperimentName[],
  versionKey: string,
  leftOutKey: string,
  longestWait: number
) {
  try {
    // Who isn't recorded can't take part, and nothing is kept for them
    if (window.localStorage.getItem(leftOutKey)) return;

    const variants: Window["__variants"] = {};
    for (const key of running) {
      const kept = window.localStorage.getItem(versionKey + key);
      const variant =
        kept === "test" || kept === "control" ? kept : Math.random() < 0.5 ? "test" : "control";
      if (kept !== variant) window.localStorage.setItem(versionKey + key, variant);
      variants[key] = variant;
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
