"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { ChangingText } from "@/components/changing-text";
import {
  DOT_SIZE,
  PLAY_TICKS,
  PLOT_HEIGHT,
  READ_TICKS,
  placeDots,
  shareLine,
  xPercent,
  yPixels,
  type Dot,
} from "@/lib/rulebook-chart";
import { LONGER_TO_READ, percentText, playText, wholeMinutes, type RulebookRow } from "@/lib/rulebooks";

/*
 * With large text on a phone, the labels don't all fit beside each other. So some are left out
 * below 10 lines of width (24px each with normal text), and more below 6.5: the table has every
 * number. A browser that doesn't know the unit `lh` shows them all, as with normal text.
 */

/** Drawn as dashed lines: reading takes this share of the playing time. The median is a fifth. */
const SHARES = [1, 0.5, 0.2, 0.1];
const SHARE_STYLES: Record<number, string> = {
  0.5: "@max-[10lh]:hidden",
  0.2: "@max-[10lh]:ml-[calc(12px-0.75lh)] @max-[6.5lh]:hidden",
  0.1: "@max-[10lh]:hidden",
};

const TICK_STYLES: Record<number, string> = {
  5: "@max-[6.5lh]:hidden",
  20: "@max-[10lh]:hidden",
  45: "max-sm:hidden", // Too close to 60 on a phone
  60: "@max-[6.5lh]:hidden",
  90: "@max-[10lh]:hidden @max-[6.5lh]:block", // Has room once 60 and 150 are gone
  150: "@max-[6.5lh]:hidden",
  360: "@max-[10lh]:ml-[min(0px,17px-0.7lh)]", // Stays inside the frame
};

/** The games named on the chart, and where, clear of the other dots. The others show their name when pointed at. */
const NAMED: Record<string, string> = {
  Vinhos: "right-2.5",
  "Twilight Imperium": "-right-1 top-5 max-sm:hidden",
  Catan: "left-2.5 @max-[6.5lh]:hidden",
  Bandido: "right-2.5 @max-[10lh]:-right-3 @max-[10lh]:-top-[1lh]",
};

/** Farther than this from every dot, the pointer shows nothing. */
const REACH = 32;

function Tooltip({ dot }: { dot: Dot }) {
  const { row } = dot;
  return (
    <div
      className="pointer-events-none absolute z-10 w-max max-w-[min(14rem,100%)] rounded-lg wrap-break-word border bg-popover px-3 py-2 text-sm shadow-md"
      style={{
        // As far along itself as the dot is along the chart, so it never leaves a narrow screen
        left: `${dot.x}%`,
        translate: `-${dot.x}%${dot.y < 110 ? "" : " -100%"}`,
        top: dot.y + (dot.y < 110 ? 12 : -12),
      }}
    >
      <ChangingText as="p" className="font-semibold text-foreground">
        {`${wholeMinutes(row.readMinutes)} min to read`}
      </ChangingText>
      <p translate="no" className="font-medium text-foreground">
        {row.name}
      </p>
      <ChangingText as="p" className="text-xs text-muted-foreground">
        {`${row.words.toLocaleString("en-US")} words · ${playText(row)} min to play · ${percentText(row.share)}`}
      </ChangingText>
    </div>
  );
}

export function RulebookChart({ rows, summary }: { rows: RulebookRow[]; summary: string }) {
  const [dots] = useState(() => placeDots(rows));
  const [active, setActive] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);

  const pointAt = (event: PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    const distances = dots.map((dot) =>
      Math.hypot(
        event.clientX - box.left - (dot.x / 100) * box.width - dot.shift,
        event.clientY - box.top - dot.y
      )
    );
    const nearest = distances.indexOf(Math.min(...distances));
    setActive(distances[nearest] <= REACH ? nearest : null);
  };

  const step = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    setActive((now) => (now === null ? 0 : (now + by + dots.length) % dots.length));
  };

  return (
    <figure className="@container rounded-xl border bg-card p-3 shadow-2xs sm:p-5">
      <p className="mb-2 text-xs text-muted-foreground @max-[6.5lh]:mb-[1.5lh]">Minutes to read</p>
      <div className="pl-6">
        <div
          ref={plot}
          role="group"
          tabIndex={0}
          aria-label={`Chart. ${summary} The arrow keys go through the games, and the table below has them all.`}
          className="relative touch-pan-y rounded-sm outline-offset-4"
          style={{ height: PLOT_HEIGHT }}
          onPointerMove={pointAt}
          onPointerDown={pointAt}
          onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={step}
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 100 ${PLOT_HEIGHT}`}
            preserveAspectRatio="none"
          >
            <polygon
              className="fill-muted"
              points={`0,0 0,${shareLine(1).y1} ${shareLine(1).x2},${shareLine(1).y2}`}
            />
            {READ_TICKS.map((minutes) => (
              <line
                key={minutes}
                x1={0}
                x2={100}
                y1={yPixels(minutes)}
                y2={yPixels(minutes)}
                vectorEffect="non-scaling-stroke"
                className="stroke-border"
              />
            ))}
            {SHARES.map((share) => (
              <line
                key={share}
                {...shareLine(share)}
                vectorEffect="non-scaling-stroke"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                className={
                  share === 1
                    ? "stroke-foreground"
                    : share === 0.2
                      ? "stroke-muted-foreground"
                      : "stroke-muted-foreground/50"
                }
              />
            ))}
          </svg>

          <div aria-hidden="true">
            {READ_TICKS.map((minutes) => (
              <span
                key={minutes}
                className="absolute right-full mr-1.5 -translate-y-1/2 text-xs tabular-nums text-muted-foreground"
                style={{ top: yPixels(minutes) }}
              >
                {minutes}
              </span>
            ))}
            {PLAY_TICKS.map((minutes) => (
              <span
                key={minutes}
                className={cn(
                  "absolute top-full mt-1.5 -translate-x-1/2 text-xs tabular-nums text-muted-foreground",
                  TICK_STYLES[minutes]
                )}
                style={{ left: `${xPercent(minutes)}%` }}
              >
                {minutes}
              </span>
            ))}
            <p className="absolute left-2 top-2 w-28 text-xs leading-snug text-muted-foreground @max-[10lh]:hidden sm:w-48 sm:text-sm">
              Longer to read than to play: {LONGER_TO_READ}
            </p>
            {SHARES.map((share) => (
              <span
                key={share}
                className={cn(
                  "absolute mt-[calc(20px-1.25lh)] -translate-x-1/2 text-xs tabular-nums",
                  share === 1 || share === 0.2
                    ? "font-medium text-foreground"
                    : "text-muted-foreground",
                  SHARE_STYLES[share]
                )}
                style={{ left: `min(${shareLine(share).x2}%, 100% - 12px)`, top: shareLine(share).y2 - 20 }}
              >
                {percentText(share)}
              </span>
            ))}
            {dots.map((dot, index) => {
              const named = NAMED[dot.row.name];
              return (
                <span
                  key={dot.row.name}
                  className="absolute"
                  style={{ left: `calc(${dot.x}% + ${dot.shift}px)`, top: dot.y }}
                >
                  <span
                    className={cn(
                      "absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-card",
                      index === active && "z-10 scale-150"
                    )}
                    style={{ width: DOT_SIZE, height: DOT_SIZE }}
                  />
                  {named && (
                    <span
                      translate="no"
                      className={cn(
                        "absolute -translate-y-1/2 whitespace-nowrap text-xs font-medium text-foreground",
                        named
                      )}
                    >
                      {dot.row.name}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          {active !== null && <Tooltip dot={dots[active]} />}
          <p aria-live="polite" className="sr-only">
            {active !== null && (
              <ChangingText>
                {`${dots[active].row.name}: ${wholeMinutes(dots[active].row.readMinutes)} minutes to read, ${playText(dots[active].row)} minutes to play.`}
              </ChangingText>
            )}
          </p>
        </div>
      </div>
      <p className="mt-8 text-right text-xs text-muted-foreground @max-[10lh]:mt-[2lh]">
        Minutes to play, at most
      </p>
      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">
        The dashed lines show where reading takes 100%, 50%, 20% and 10% of the playing time.
        Both scales are logarithmic. Dots that would overlap are moved aside.
      </figcaption>
    </figure>
  );
}
