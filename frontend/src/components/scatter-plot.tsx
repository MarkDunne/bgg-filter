"use client";

import { useId, useMemo } from "react";
import { Game } from "@/types/game";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
} from "recharts";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { useChartZoom } from "@/hooks/use-chart-zoom";
import { ChangingText } from "@/components/changing-text";
import posthog from "posthog-js";

export interface ScatterPlotProps {
  games: Game[];
  maxRank: number;
  highlightedGame: number | null;
  onHover: (id: number | null) => void;
  onClick: (id: number) => void;
}

function getRankColor(rank: number, maxRank: number): string {
  const clampedRank = Math.min(rank, maxRank + 1);
  const t = maxRank > 0 ? (clampedRank - 1) / maxRank : 0;
  const lightness = 0.56 + t * 0.24;
  const chroma = 0.165 - t * 0.135;
  return `oklch(${lightness.toFixed(3)} ${chroma.toFixed(3)} 28)`;
}

export function ScatterPlot({
  games,
  maxRank,
  highlightedGame,
  onHover,
  onClick,
}: ScatterPlotProps) {
  const data = useMemo(
    () =>
      games.map((g) => ({
        id: g.id,
        name: g.name,
        complexity: g.complexity,
        rating: g.bayesaverage,
        score: g.goldilocks_score,
        color: getRankColor(g.goldilocks_score, maxRank),
      })),
    [games, maxRank]
  );

  // Ordered Pareto-optimal frontier points (Goldilocks Score 1)
  const frontierSegments = useMemo(() => {
    const optimal = data
      .filter((d) => d.score === 1)
      .sort((a, b) => a.complexity - b.complexity);
    const segments: Array<[{ x: number; y: number }, { x: number; y: number }]> = [];
    for (let i = 0; i < optimal.length - 1; i++) {
      segments.push([
        { x: optimal[i].rating, y: optimal[i].complexity },
        { x: optimal[i + 1].rating, y: optimal[i + 1].complexity },
      ]);
    }
    return segments;
  }, [data]);

  const naturalBounds = useMemo(() => {
    if (data.length === 0) return { left: 6, right: 9, bottom: 1, top: 5 };
    const ratings = data.map((d) => d.rating);
    const complexities = data.map((d) => d.complexity);
    return {
      left: Math.floor((Math.min(...ratings) - 0.08) * 10) / 10,
      right: Math.ceil((Math.max(...ratings) + 0.08) * 10) / 10,
      bottom: Math.max(1, Math.floor((Math.min(...complexities) - 0.2) * 10) / 10),
      top: Math.min(5, Math.ceil((Math.max(...complexities) + 0.2) * 10) / 10),
    };
  }, [data]);

  const { chartRef, currentBounds, isZoomed, isSelecting, selectionArea, resetZoom, handlers } =
    useChartZoom(naturalBounds);

  const highlighted = highlightedGame ? data.find((d) => d.id === highlightedGame) : null;
  const optimalCount = data.filter((d) => d.score === 1).length;
  const labelId = useId();

  return (
    <div
      className="w-full h-[320px] sm:h-[360px] bg-card rounded-xl border shadow-xs p-3.5 sm:p-4 flex flex-col"
      role="img"
      aria-labelledby={labelId}
    >
      {/* Hidden, or some screen readers read it as the picture's name and then once more as a text */}
      <ChangingText id={labelId} className="sr-only" aria-hidden="true">
        {`Scatter plot showing ${data.length} games by rating and complexity. ${optimalCount} with Goldilocks Score 1 (optimal).`}
      </ChangingText>
      <div className="flex flex-wrap justify-between items-center gap-2 mb-2 text-xs" aria-hidden="true">
        <div className="flex items-center gap-2">
          {isZoomed ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetZoom();
                posthog.capture("chart_zoom_reset");
              }}
              className="h-6 px-2 text-xs"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset zoom
            </Button>
          ) : (
            <span className="text-muted-foreground">Drag to zoom · Click a dot to pin</span>
          )}
        </div>

        <div className="flex max-[20rem]:flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: getRankColor(1, maxRank) }}
            />
            Goldilocks #1
          </span>
          <span>→</span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: getRankColor(maxRank + 1, maxRank) }}
            />
            Further from Goldilocks
          </span>
        </div>
      </div>

      <div
        ref={chartRef}
        // A click on a dot focuses the group around all of them, which no keyboard reaches
        className="outline-none flex-1 min-h-0 [&_g:focus]:outline-none"
        style={{ userSelect: "none" }}
        {...handlers}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={120} minHeight={220}>
          <ScatterChart
            margin={{ top: 10, right: 14, bottom: 24, left: 6 }}
            aria-label="Chart of the games in the table" // The Tab key stops here, and the arrow keys show the games
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.8} />
            <XAxis
              dataKey="rating"
              type="number"
              domain={[currentBounds.left, currentBounds.right]}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              allowDataOverflow
              tickFormatter={(v) => v.toFixed(1)}
              label={{
                value: "BGG Rating (higher is better) →",
                position: "bottom",
                offset: 6,
                fontSize: 11,
                fill: "var(--muted-foreground)",
              }}
            />
            <YAxis
              dataKey="complexity"
              type="number"
              domain={[currentBounds.bottom, currentBounds.top]}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              allowDataOverflow
              tickFormatter={(v) => v.toFixed(1)}
              label={{
                value: "Complexity (lower is simpler)",
                angle: -90,
                position: "insideLeft",
                offset: 12,
                fontSize: 11,
                fill: "var(--muted-foreground)",
                style: { textAnchor: "middle" }, // Recharts starts it at the middle, and it runs out at the top
              }}
            />
            <Tooltip
              cursor={{ strokeDasharray: "3 3", stroke: "var(--border)" }}
              content={({ payload }) => {
                if (!payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg max-w-[240px]">
                    <p
                      translate="no"
                      className="font-semibold text-sm text-foreground leading-snug"
                    >
                      {d.name}
                    </p>
                    <ChangingText
                      as="p"
                      className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5"
                    >
                      {`Rating ${d.rating.toFixed(2)} · Weight ${d.complexity.toFixed(2)}`}
                    </ChangingText>
                    <ChangingText
                      as="p"
                      className="text-xs font-medium mt-1"
                      style={{ color: d.score === 1 ? d.color : "var(--muted-foreground)" }}
                    >
                      {d.score === 1
                        ? "Goldilocks Score 1 · Optimal"
                        : `Goldilocks Score ${d.score}`}
                    </ChangingText>
                  </div>
                );
              }}
            />

            {frontierSegments.map((segment, idx) => (
              <ReferenceLine
                key={idx}
                segment={segment}
                stroke="var(--primary)"
                strokeOpacity={0.35}
                strokeDasharray="4 4"
                strokeWidth={1.5}
                ifOverflow="hidden"
              />
            ))}

            {isSelecting && selectionArea && (
              <ReferenceArea
                x1={selectionArea.x1}
                x2={selectionArea.x2}
                y1={selectionArea.y1}
                y2={selectionArea.y2}
                stroke="var(--primary)"
                strokeOpacity={0.5}
                fill="var(--primary)"
                fillOpacity={0.12}
              />
            )}

            <Scatter
              data={data}
              onMouseEnter={(e) => onHover(e.id)}
              onMouseLeave={() => onHover(null)}
              onClick={(e) => onClick(e.id)}
              cursor="pointer"
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.color}
                  fillOpacity={entry.score === 1 ? 0.95 : 0.72}
                  r={entry.score === 1 ? 6 : Math.max(3, 5.5 - entry.score * 0.35)}
                />
              ))}
            </Scatter>

            {highlighted && (
              <ReferenceDot
                x={highlighted.rating}
                y={highlighted.complexity}
                r={9}
                fill={highlighted.color}
                stroke="var(--foreground)"
                strokeWidth={2}
                style={{ pointerEvents: "none" }} // It covers the dot, which takes the click
              />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
