import { ImageResponse } from "next/og";

export const alt = "What board game should I play? Four questions, then three games for your table.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const QUESTIONS = [
  "How many are playing?",
  "How long have you got?",
  "What kind of evening?",
  "How deep a game?",
];

export default function OpenGraphImage() {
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
          padding: "56px 64px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560, gap: 24 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#b0452f" }}>FindMeABoardgame.com</div>
          <div
            style={{
              display: "flex",
              fontSize: 76,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: "#1c2230",
            }}
          >
            What board game should I play?
          </div>
          <div style={{ display: "flex", fontSize: 30, lineHeight: 1.4, color: "#525b6c" }}>
            Three games for your table, with the reasons.
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 440, gap: 20 }}>
          {QUESTIONS.map((question) => (
            <div
              key={question}
              style={{
                display: "flex",
                background: "#c8553d",
                borderRadius: 20,
                padding: "28px 32px",
                fontSize: 31,
                color: "#ffffff",
              }}
            >
              {question}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
