import assert from "node:assert/strict";
import { test } from "node:test";
import { OWN_LIST_PAGES, ownListPath } from "./own-lists.ts";
import { lastChange } from "./page-dates.ts";
import { VOTE_LIST_PAGES, voteListPath } from "./vote-lists.ts";

test("every list has a date of its own, so that a new one doesn't pass for as old as the data", () => {
  const paths = [...OWN_LIST_PAGES.map(ownListPath), ...VOTE_LIST_PAGES.map(voteListPath)];
  for (const path of paths) assert.ok(lastChange(path), path);
});
