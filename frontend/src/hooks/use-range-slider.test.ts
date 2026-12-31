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

/** Presses a button of the mouse, 0 for the left one or a finger. Says whether the slider moves. */
function press({ slider }: ReturnType<typeof drawSlider>, button = 0) {
  let moves = true;
  slider.onPointerDown({ button, preventDefault: () => (moves = false) });
  return moves;
}

/** A handle is pressed, moved through `steps` and let go. */
function drag(drawn: ReturnType<typeof drawSlider>, ...steps: number[][]) {
  const { slider } = drawn;
  press(drawn);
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

test("a handle is free again after each movement", () => {
  const drawn = drawSlider([2, 3]);
  drag(drawn, [2, 2.6]);
  drag(drawn); // Only pressed. The range that the slider was drawn with is still [2, 3]
  assert.deepEqual(drawn.finished, [[2, 2.6]]);
});

test("a movement that the browser breaks off is forgotten", () => {
  for (const end of ["onPointerCancel", "onLostPointerCapture"] as const) {
    const drawn = drawSlider([2, 3]);
    press(drawn);
    drawn.slider.onValueChange([2, 2.5]);
    drawn.slider[end]();
    drag(drawn);
    assert.deepEqual(drawn.finished, []);
  }
});

test("only the left button and a finger move the slider", () => {
  assert.deepEqual([0, 1, 2].map((button) => press(drawSlider([2, 3]), button)), [true, false, false]);
});

test("each press of an arrow key is reported at once", () => {
  const drawn = drawSlider([2, 3]);
  drawn.slider.onKeyDown();
  drawn.slider.onValueChange([2, 2.9]);
  assert.deepEqual(drawn.finished, [[2, 2.9]]);
});

test("a key pressed during a drag doesn't end it", () => {
  const drawn = drawSlider([2, 3]);
  press(drawn);
  drawn.slider.onKeyDown();
  for (const step of [[2, 2.8], [2, 2.6]]) {
    drawn.slider.onPointerMove();
    drawn.slider.onValueChange(step);
  }
  drawn.slider.onPointerUp();
  assert.deepEqual(drawn.finished, [[2, 2.6]]);
});
