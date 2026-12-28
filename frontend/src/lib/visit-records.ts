/**
 * What this browser keeps for our own counting: no cookie and no visitor number, only two choices that
 * somebody made here, and the version of a running A/B test (src/lib/experiments.ts). The About page
 * tells visitors so, so change both together.
 */

/** Set by the button on the About page. No visit from this browser is recorded while it is there. */
export const LEFT_OUT_KEY = "leave-my-visits-out";
/** Set by ?internal=1, for our own browsers. Their visits are recorded with a mark. */
const INTERNAL_KEY = "internal-visits";
/** Followed by the test's name. Holds "test" or "control". */
export const VERSION_KEY = "ab-test.";

const listeners = new Set<() => void>();

function has(key: string) {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

/** False if this browser doesn't let us keep anything. */
function set(key: string, on: boolean) {
  try {
    if (on) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export const isLeftOut = () => has(LEFT_OUT_KEY);
export const isInternal = () => has(INTERNAL_KEY);
export const markInternal = (on: boolean) => set(INTERNAL_KEY, on);

export function leaveOut(on: boolean) {
  const isKept = set(LEFT_OUT_KEY, on);
  if (on && isKept) {
    // They take part in no test from now on, on the page that is open either
    clearOldRecords([]);
    delete window.__variants;
    delete document.documentElement.dataset.test;
  }
  listeners.forEach((listener) => listener());
  return isKept;
}

export function onLeftOutChange(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab of the same browser changes it
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Removes the visitor number and the session that PostHog kept in this browser until we stopped using
 * them, and the versions of tests that have ended. Our own mark was part of the former, and is kept.
 */
export function clearOldRecords(running: readonly string[]) {
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      for (const key of Object.keys(store)) {
        if (/^ph_.*_posthog$/.test(key) && store.getItem(key)?.includes('"is_internal":true')) {
          markInternal(true);
        }
        const hasEnded = key.startsWith(VERSION_KEY) && !running.includes(key.slice(VERSION_KEY.length));
        if (key.startsWith("ph_") || hasEnded) store.removeItem(key);
      }
    }
  } catch {
    // No storage, so nothing was kept
  }
}
