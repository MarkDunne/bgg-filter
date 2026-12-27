import assert from "node:assert/strict";
import { test } from "node:test";
import { HIDDEN, hideSearchInAddresses, searchForEvent } from "./typed-text.ts";

test("a search is recorded in one form, and never whole when it is long", () => {
  assert.equal(searchForEvent("  Ticket  to RIDE "), "ticket to ride");
  assert.equal(searchForEvent("7 Wonders Duel"), "7 wonders duel");
  assert.equal(searchForEvent("1830: Railways & Robber Barons"), "1830: railways & robber barons");
  assert.equal(searchForEvent("   "), undefined);
  assert.equal(searchForEvent("a".repeat(200))?.length, 60);
});

test("a search that looks like an email address or a phone number is not recorded", () => {
  for (const typed of [
    "someone@example.com",
    "catan someone@example",
    "someone＠example.com",
    `${"a".repeat(70)}@example.com`,
    "+44 20 7946 0958",
    "(020) 7946-0958",
    "call 555.010.9999 now",
    "5550109",
    "٠٢٠٧٩٤٦٠٩٥٨",
  ]) {
    assert.equal(searchForEvent(typed), HIDDEN, typed);
  }
});

test("addresses lose the search and keep everything else", () => {
  assert.equal(
    hideSearchInAddresses("https://x.com/players/solo?best=0&search=some%40one.com&time=60#top"),
    "https://x.com/players/solo?best=0&search=hidden&time=60#top"
  );
  assert.equal(
    hideSearchInAddresses(JSON.stringify({ a: "/?search=ab+c", b: "/?research=1", c: 1 })),
    '{"a":"/?search=hidden","b":"/?research=1","c":1}'
  );
});
