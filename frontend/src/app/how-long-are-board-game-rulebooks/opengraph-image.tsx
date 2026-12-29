import { ImageResponse } from "next/og";
import RULEBOOKS from "@/data/rulebooks.json";
import { placeDots, PLOT_HEIGHT, shareLine } from "@/lib/rulebook-chart";
import { LONGER_TO_READ, toRow, type Rulebook } from "@/lib/rulebooks";

export const alt = "How long are board game rulebooks? A chart of reading time against playing time.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PLOT_WIDTH = 600;
const HEIGHT = 440;
/** The chart on the page is taller than this picture allows. */
const y = (pixels: number) => (pixels / PLOT_HEIGHT) * HEIGHT;
const DOTS = placeDots((RULEBOOKS as Rulebook[]).map(toRow));

export default function OpenGraphImage() {
  const line = shareLine(1);
  const fifth = shareLine(0.2);
  const x = (percent: number) => (percent / 100) * PLOT_WIDTH;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "#faf7f2",
          padding: "48px 56px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 420, gap: 24 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#b0452f" }}>FindMeABoardgame.com</div>
          <div
            style={{
              display: "flex",
              fontSize: 64,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: "#1c2230",
            }}
          >
            How long are board game rulebooks?
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, color: "#525b6c" }}>
            {`${DOTS.length} counted. The median takes about a fifth of the playing time.`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", fontSize: 22, color: "#525b6c" }}>Minutes to read</div>
          <div style={{ display: "flex", position: "relative", width: PLOT_WIDTH, height: HEIGHT }}>
            <svg width={PLOT_WIDTH} height={HEIGHT} viewBox={`0 0 ${PLOT_WIDTH} ${HEIGHT}`}>
              <rect width={PLOT_WIDTH} height={HEIGHT} fill="#fffdf9" />
              <polygon points={`0,0 0,${y(line.y1)} ${x(line.x2)},${y(line.y2)}`} fill="#ebe5dc" />
              <line
                x1={0}
                y1={y(line.y1)}
                x2={x(line.x2)}
                y2={y(line.y2)}
                stroke="#1c2230"
                strokeWidth={2.5}
                strokeDasharray="9 6"
              />
              <line
                x1={x(fifth.x1)}
                y1={y(fifth.y1)}
                x2={x(fifth.x2)}
                y2={y(fifth.y2)}
                stroke="#525b6c"
                strokeWidth={2.5}
                strokeDasharray="9 6"
              />
              {DOTS.map((dot) => (
                <circle key={dot.row.name} cx={x(dot.x) + dot.shift} cy={y(dot.y)} r={5} fill="#c8553d" />
              ))}
            </svg>
            <div
              style={{
                display: "flex",
                position: "absolute",
                left: 16,
                top: 14,
                width: 210,
                fontSize: 22,
                lineHeight: 1.3,
                color: "#525b6c",
              }}
            >
              {`Longer to read than to play: ${LONGER_TO_READ}`}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 22, color: "#525b6c" }}>
            Minutes to play, at most
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
