import type { RulebookRow } from "./rulebooks.ts";

/*
 * Both axes are logarithmic, so that a quick card game and an all-day game fit on a phone, and so
 * that "half the playing time" is a straight line. Widths are in percent, because the chart is as
 * wide as the screen. Its height is fixed, which lets the server place the dots.
 */

export const PLOT_HEIGHT = 520;
export const DOT_SIZE = 8;
const X_RANGE = [4, 400] as const;
const Y_RANGE = [1, 70] as const;

export const PLAY_TICKS = [5, 10, 20, 30, 45, 60, 90, 150, 360];
export const READ_TICKS = [1, 2, 5, 10, 20, 40];

const along = (value: number, [from, to]: readonly [number, number]) =>
  Math.log(value / from) / Math.log(to / from);

/** Browsers shorten long numbers in styles, which React would take for a changed page. */
const short = (value: number) => Math.round(value * 100) / 100;

/** From the left edge, in percent. */
export const xPercent = (playMinutes: number) => short(along(playMinutes, X_RANGE) * 100);
/** From the top, in pixels. */
export const yPixels = (readMinutes: number) =>
  short((1 - along(readMinutes, Y_RANGE)) * PLOT_HEIGHT);

/** Where the line for "reading takes this share of the playing time" leaves the plot. */
export function shareLine(share: number) {
  const startPlay = Math.max(X_RANGE[0], Y_RANGE[0] / share);
  const endPlay = Math.min(X_RANGE[1], Y_RANGE[1] / share);
  return {
    x1: xPercent(startPlay),
    y1: yPixels(startPlay * share),
    x2: xPercent(endPlay),
    y2: yPixels(endPlay * share),
  };
}

export interface Dot {
  row: RulebookRow;
  x: number;
  y: number;
  /** Pixels to the side, for games that would cover each other. */
  shift: number;
}

const STEP = 3;
/** Dots may touch, but each has to stay easy to tell from the next. */
export const LEAST_DISTANCE = 6;
/** The width of the plot on a small phone, on a common one and on a computer. */
const PLOT_WIDTHS = [230, 285, 655];

/** The space between the middles of two dots, at the width where they are closest. */
export function distance(a: Dot, b: Dot): number {
  const across = PLOT_WIDTHS.map((width) =>
    Math.abs(((a.x - b.x) / 100) * width + a.shift - b.shift)
  );
  return Math.hypot(Math.min(...across), a.y - b.y);
}

/** Moves dots aside, from left to right, until each can be told from the next. */
export function placeDots(rows: RulebookRow[]): Dot[] {
  const placed: Dot[] = [];
  for (const row of [...rows].sort((a, b) => a.playMinutes - b.playMinutes || b.words - a.words)) {
    const dot = { row, x: xPercent(row.playMinutes), y: yPixels(row.readMinutes), shift: 0 };
    for (let turn = 1; placed.some((other) => distance(dot, other) < LEAST_DISTANCE); turn++) {
      dot.shift = Math.ceil(turn / 2) * STEP * (turn % 2 ? 1 : -1);
    }
    placed.push(dot);
  }
  return placed;
}
