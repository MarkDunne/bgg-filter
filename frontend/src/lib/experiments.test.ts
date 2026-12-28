import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { assignVariants, type ExperimentName } from "./experiments.ts";

const KEY = "three-questions" as ExperimentName;

/** A browser with a store, which keeps what was put in it from one page load to the next. */
function open(kept: Record<string, string>) {
  const dataset: Record<string, string> = {};
  const page = {
    localStorage: {
      getItem: (key: string) => kept[key] ?? null,
      setItem: (key: string, value: string) => void (kept[key] = value),
    },
    location: { pathname: "/" },
    setTimeout: () => 0,
  } as unknown as Window & typeof globalThis;
  Object.assign(globalThis, { window: page, document: { documentElement: { dataset } } });
  assignVariants([KEY], "ab-test.", "leave-my-visits-out", 3000);
  return { variant: page.__variants?.[KEY], shown: dataset.test };
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "document");
});

test("a visitor keeps the version of their first visit, and nothing else is stored", () => {
  for (let visitor = 0; visitor < 50; visitor++) {
    const kept: Record<string, string> = {};
    const first = open(kept);
    assert.deepEqual(kept, { "ab-test.three-questions": first.variant });
    for (let visit = 0; visit < 5; visit++) assert.deepEqual(open(kept), first);
  }
});

test("about half of all visitors get each version", () => {
  let tests = 0;
  for (let visitor = 0; visitor < 4000; visitor++) if (open({}).variant === "test") tests++;
  assert.ok(tests > 1800 && tests < 2200, `${tests} of 4000`);
});

test("someone who asked to be left out gets the normal version, and nothing is stored", () => {
  const kept = { "leave-my-visits-out": "1" };
  assert.deepEqual(open(kept), { variant: undefined, shown: undefined });
  assert.deepEqual(kept, { "leave-my-visits-out": "1" });
});
