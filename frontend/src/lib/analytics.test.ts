import assert from "node:assert/strict";
import { test } from "node:test";
import type { CaptureResult } from "posthog-js";
import { dropWrongTitle, hideTypedSearch } from "./analytics.ts";

const pageView = (properties: CaptureResult["properties"]) =>
  ({ uuid: "1", event: "$pageview", properties }) as CaptureResult;

test("a page left before its title arrived is not reported with the next page's title", () => {
  const left = pageView({
    $current_url: "https://x.com/?search=someone",
    title: "Next page",
    has_wrong_title: true,
  });
  assert.deepEqual(hideTypedSearch(dropWrongTitle(left))?.properties, {
    $current_url: "https://x.com/?search=hidden",
    title: "",
  });
});

test("any other page view keeps its title", () => {
  const seen = pageView({ title: "This page" });
  assert.equal(dropWrongTitle(seen)?.properties.title, "This page");
});
