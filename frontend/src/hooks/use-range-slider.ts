import { useRef, useState, type PointerEvent } from "react";

type Range = [number, number];

/**
 * The props of a slider with two handles, for a `range` that only changes once a movement is over.
 * `onFinish` then gets the new range, once. Radix's own `onValueCommit` can't be used for that: it
 * says nothing when the right handle is let go on the left one or any handle where it began, and
 * with the arrow keys it comes before the last `onValueChange`, not after it.
 */
export function useRangeSlider(range: Range, onFinish: (range: Range) => void) {
  const [held, setHeld] = useState<Range | null>(null); // Null unless a handle is on its way
  const latest = useRef<Range | null>(null); // As `held`, but before it is drawn
  const isByKey = useRef(false);

  const hold = (next: Range | null) => {
    latest.current = next;
    setHeld(next);
  };
  const setByPointer = () => {
    isByKey.current = false;
  };

  return {
    value: held ?? range,
    onKeyDown: () => {
      isByKey.current = true;
    },
    onPointerDown: (event: Pick<PointerEvent, "button" | "preventDefault">) => {
      if (event.button !== 0) event.preventDefault(); // Radix would move a handle on a right-click
      setByPointer();
    },
    onPointerMove: setByPointer,
    onValueChange: (next: number[]) => {
      if (isByKey.current) onFinish(next as Range); // Each press is a movement of its own
      else hold(next as Range);
    },
    onPointerUp: () => {
      const end = latest.current;
      hold(null);
      if (end && end.join() !== range.join()) onFinish(end);
    },
    onPointerCancel: () => hold(null), // The finger scrolls the page instead
    onLostPointerCapture: () => hold(null), // Another tab came to the front, with the button still down
  };
}
