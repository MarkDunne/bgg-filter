"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ScatterPlotProps } from "./scatter-plot";

function ChartFrame({ children }: { children?: React.ReactNode }) {
  return (
    <div className="w-full h-[320px] sm:h-[360px] bg-card rounded-xl border shadow-xs flex items-center justify-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

const ScatterPlot = dynamic<ScatterPlotProps>(
  () =>
    import("./scatter-plot").then(
      (module) => module.ScatterPlot,
      // Without this, a lost connection would take the whole page down
      () =>
        function ChartFailed() {
          return <ChartFrame>The chart didn’t load. Reload the page to try again.</ChartFrame>;
        }
    ),
  { ssr: false, loading: () => <ChartFrame>Loading the chart…</ChartFrame> }
);

/**
 * Draws the chart only while it is almost in view, and loads its library, about 100 KB, the first
 * time. On a phone it comes after the list, so typing in the search box doesn't wait for a chart
 * that nobody sees.
 */
export function LazyScatterPlot(props: ScatterPlotProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), {
      rootMargin: "800px",
    });
    observer.observe(frameRef.current!);
    return () => observer.disconnect();
  }, []);

  return <div ref={frameRef}>{isNear ? <ScatterPlot {...props} /> : <ChartFrame />}</div>;
}
