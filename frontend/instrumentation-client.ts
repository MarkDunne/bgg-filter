import posthog from "posthog-js";

window.clearTimeout(window.__variantsTimeout);

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
  api_host: "/ingest",
  ui_host: "https://eu.posthog.com",
  defaults: "2025-05-24",
  capture_exceptions: true,
  debug: process.env.NODE_ENV === "development",
  person_profiles: "always",
  persistence: "localStorage",
  session_recording: {
    maskAllInputs: false
  },
  // These two are for A/B tests and do nothing while none is running.
  bootstrap: window.__newVisitorId ? { distinctID: window.__newVisitorId } : {},
  before_send: (event) => {
    if (event && window.__variants) {
      for (const [key, variant] of Object.entries(window.__variants)) {
        event.properties[`$feature/${key}`] = variant;
      }
    }
    return event;
  },
});
