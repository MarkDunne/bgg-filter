import posthog from "posthog-js";
// Otherwise PostHog fetches this after the page has started, and misses the errors until then
import "posthog-js/dist/exception-autocapture";
import { dropWrongTitle, hideTypedSearch } from "@/lib/analytics";
import { hideSearchInAddresses } from "@/lib/typed-text";

// ?internal=1 marks every later visit from this browser as our own, and ?internal=0 undoes it.
// It leaves the address at once, so that nobody shares it.
const address = new URL(window.location.href);
const internal = address.searchParams.get("internal");
if (internal !== null) {
  address.searchParams.delete("internal");
  window.history.replaceState(window.history.state, "", address);
}

window.clearTimeout(window.__variantsTimeout);

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
  api_host: "/ingest",
  ui_host: "https://eu.posthog.com",
  defaults: "2025-05-24",
  capture_pageview: true, // The first page only. PageViews reports the others.
  capture_exceptions: true,
  debug: process.env.NODE_ENV === "development",
  person_profiles: "always",
  persistence: "localStorage",
  session_recording: {
    // Replays never show what visitors type. Text that repeats it needs the class "ph-mask".
    maskAllInputs: true,
    maskCapturedNetworkRequestFn: (request) => ({
      ...request,
      name: request.name && hideSearchInAddresses(request.name),
    }),
  },
  // This and the first part of before_send are for A/B tests, and do nothing while none is running.
  bootstrap: window.__newVisitorId ? { distinctID: window.__newVisitorId } : {},
  before_send: [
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

if (internal === "1") posthog.register({ is_internal: true });
if (internal === "0") posthog.unregister("is_internal");
