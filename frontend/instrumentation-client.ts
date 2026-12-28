import posthog from "posthog-js";
// Otherwise PostHog fetches this after the page has started, and misses the errors until then
import "posthog-js/dist/exception-autocapture";
import { dropWrongTitle, hideTypedSearch } from "@/lib/analytics";
import { RUNNING } from "@/lib/experiments";
import { clearOldRecords, isInternal, isLeftOut, markInternal } from "@/lib/visit-records";

// ?internal=1 marks every later visit from this browser as our own, and ?internal=0 undoes it.
// It leaves the address at once, so that nobody shares it.
const address = new URL(window.location.href);
const internal = address.searchParams.get("internal");
if (internal !== null) {
  address.searchParams.delete("internal");
  window.history.replaceState(window.history.state, "", address);
}

clearOldRecords(RUNNING);
if (internal === "1") markInternal(true);
if (internal === "0") markInternal(false);

if (!isLeftOut()) {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: "/ingest",
    ui_host: "https://eu.posthog.com",
    defaults: "2025-05-24",
    // Keeps nothing in the browser. PostHog's server makes a visitor number that lasts one day, and
    // drops the address it was made from. **Without "Cookieless tracking" in the project's settings,
    // PostHog throws every one of these events away.** See "What we record" in the README.
    cookieless_mode: "always",
    persistence: "memory", // Otherwise PostHog reads what it once stored before it stops storing
    // No replays, wherever the project's own switch stands
    disable_session_recording: true,
    capture_heatmaps: false,
    person_profiles: "identified_only", // We identify nobody, so no profile is made
    capture_pageview: true, // The first page only. PageViews reports the others.
    capture_exceptions: true,
    debug: process.env.NODE_ENV === "development",
    before_send: [
      // Also stops a page that was open when the visitor chose to be left out
      (event) => (isLeftOut() ? null : event),
      // For A/B tests. Does nothing while none is running.
      (event) => {
        if (event && window.__variants) {
          for (const [key, variant] of Object.entries(window.__variants)) {
            event.properties[`$feature/${key}`] = variant;
          }
        }
        return event;
      },
      dropWrongTitle,
      hideTypedSearch,
    ],
  });

  // Lasts as long as the page, so every page load needs it again
  if (isInternal()) posthog.register({ is_internal: true });
}
