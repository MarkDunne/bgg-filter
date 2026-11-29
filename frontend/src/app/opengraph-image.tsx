import { ImageResponse } from "next/og";
import { DATASET_META } from "@/lib/games";

export const alt = "Find Me a Boardgame — Best Board Games by Complexity & Rating";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DOTS = [
  { x: 18, y: 78, optimal: true },
  { x: 30, y: 62, optimal: true },
  { x: 46, y: 45, optimal: true },
  { x: 65, y: 31, optimal: true },
  { x: 84, y: 18, optimal: true },
  { x: 28, y: 80, optimal: false },
  { x: 40, y: 70, optimal: false },
  { x: 52, y: 63, optimal: false },
  { x: 60, y: 50, optimal: false },
  { x: 72, y: 48, optimal: false },
  { x: 78, y: 36, optimal: false },
  { x: 45, y: 82, optimal: false },
  { x: 64, y: 72, optimal: false },
  { x: 85, y: 58, optimal: false },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#faf7f2",
          color: "#1e2430",
          padding: "56px 64px",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "62%",
            gap: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: 20,
              fontWeight: 600,
              color: "#c8553d",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            FindMeABoardgame.com
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: "#1c2230",
            }}
          >
            Find the Best Board Game for Your Complexity
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              lineHeight: 1.4,
              color: "#525b6c",
            }}
          >
            {`Compare ${DATASET_META.gameCount.toLocaleString()} top BoardGameGeek titles by rating, rules weight, and Goldilocks Score.`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "34%",
            height: "420px",
            background: "#ffffff",
            borderRadius: "24px",
            border: "2px solid #e7e1d8",
            padding: "24px",
            position: "relative",
            boxShadow: "0 16px 40px rgba(30, 36, 48, 0.08)",
          }}
        >
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: "#1c2230",
              marginBottom: "12px",
            }}
          >
            Goldilocks Frontier
          </div>
          <div
            style={{
              position: "relative",
              flex: 1,
              borderLeft: "2px solid #d9d1c5",
              borderBottom: "2px solid #d9d1c5",
              display: "flex",
            }}
          >
            {DOTS.map((dot, idx) => (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left: `${dot.x}%`,
                  top: `${dot.y}%`,
                  width: dot.optimal ? "18px" : "12px",
                  height: dot.optimal ? "18px" : "12px",
                  borderRadius: "9999px",
                  background: dot.optimal ? "#c8553d" : "#d8c9bc",
                  border: dot.optimal ? "3px solid #faf7f2" : "none",
                }}
              />
            ))}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "10px",
              fontSize: 14,
              color: "#6b7280",
            }}
          >
            <span>Lower Weight</span>
            <span>Higher Rating →</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
