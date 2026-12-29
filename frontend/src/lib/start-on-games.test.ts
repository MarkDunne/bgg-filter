import assert from "node:assert/strict";
import { test } from "node:test";
import { FINDER_PATH } from "./site.ts";
import { FOLD_SCRIPT } from "./start-on-games.ts";

const ORIGIN = "https://www.example.com";

/** Runs the script as the browser does, with nothing around it but the page. */
function isFolded(referrer: string, state: unknown = null): boolean {
  const dataset: Record<string, string> = {};
  new Function("window", "document", FOLD_SCRIPT)(
    { history: { state }, location: { origin: ORIGIN } },
    { referrer, currentScript: { parentElement: { dataset } } }
  );
  return dataset.folded === "";
}

test("a link from outside starts on the games", () => {
  for (const referrer of ["", "https://chatgpt.com/", "https://www.example.com.evil.org/"]) {
    assert.ok(isFolded(referrer), referrer);
    assert.ok(isFolded(referrer, { questionsOpen: false }), referrer);
  }
});

test("so does one on the finder's own page", () => {
  assert.ok(isFolded(ORIGIN + FINDER_PATH));
  assert.ok(isFolded(`${ORIGIN}${FINDER_PATH}?players=4`));
});

test("a link on another of our pages opens the questions, as it says", () => {
  for (const path of ["/", "/players/4-players", `${FINDER_PATH}/these-three?players=4&games=azul`]) {
    assert.ok(!isFolded(ORIGIN + path), path);
  }
});

test("questions that were open stay open after a reload or the Back button", () => {
  assert.ok(!isFolded("", { questionsOpen: true }));
  assert.ok(!isFolded(ORIGIN + FINDER_PATH, { questionsOpen: true }));
});
