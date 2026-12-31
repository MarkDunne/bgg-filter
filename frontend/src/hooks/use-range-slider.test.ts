import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useRangeSlider } from "./use-range-slider.ts";

/** The slider's props after its first draw, and the ranges that it has reported since. */
function drawSlider(range: [number, number]) {
  const finished: number[][] = [];
  let slider!: ReturnType<typeof useRangeSlider>;
  function Probe() {
    slider = useRangeSlider(range, (next) => finished.push(next));
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  return { slider, finished };
}

/** A handle is pressed, moved through `steps` and let go. */
function drag({ slider }: ReturnType<typeof drawSlider>, ...steps: number[][]) {
  slider.onPointerDown();
  for (const step of steps) {
    slider.onPointerMove();
    slider.onValueChange(step);
  }
  slider.onPointerUp();
}

test("a drag is reported once, with the range where it ends", () => {
  const drawn = drawSlider([2, 3]);
  drag(drawn, [2, 2.8], [2, 2.6]);
  assert.deepEqual(drawn.finished, [[2, 2.6]]);
});

test("the handles can meet, from either side", () => {
  for (const end of [[2, 2], [3, 3]]) {
    const drawn = drawSlider([2, 3]);
    drag(drawn, [2.5, 3], end);
    assert.deepEqual(drawn.finished, [end]);
  }
});

test("nothing is reported when nothing has changed", () => {
  const drawn = drawSlider([2, 3]);
  drag(drawn);
  drag(drawn, [2, 2.5], [2, 3]);
  assert.deepEqual(drawn.finished, []);
});

test("a movement that becomes a scroll of the page is forgotten", () => {
  const drawn = drawSlider([2, 3]);
  drawn.slider.onPointerDown();
  drawn.slider.onValueChange([2, 2.5]);
  drawn.slider.onPointerCancel();
  drag(drawn);
  assert.deepEqual(drawn.finished, []);
});

test("each press of an arrow key is reported at once", () => {
  const drawn = drawSlider([2, 3]);
  drawn.slider.onKeyDown();
  drawn.slider.onValueChange([2, 2.9]);
  assert.deepEqual(drawn.finished, [[2, 2.9]]);
});

test("a key pressed during a drag doesn't end it", () => {
  const drawn = drawSlider([2, 3]);
  drawn.slider.onPointerDown();
  drawn.slider.onKeyDown();
  for (const step of [[2, 2.8], [2, 2.6]]) {
    drawn.slider.onPointerMove();
    drawn.slider.onValueChange(step);
  }
  drawn.slider.onPointerUp();
  assert.deepEqual(drawn.finished, [[2, 2.6]]);
});
