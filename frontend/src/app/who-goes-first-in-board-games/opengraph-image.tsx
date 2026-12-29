import { ImageResponse } from "next/og";
import FIRST_PLAYERS from "@/data/first-players.json";
import { countWays, type FirstPlayerRule, type Way } from "@/lib/first-players";

export const alt =
  "Who goes first in board games? A chart of how rulebooks pick who starts: by chance, by something playful or by age.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RULES = FIRST_PLAYERS as FirstPlayerRule[];
const COUNTS = countWays(RULES);
const gamesWith = (way: Way) => COUNTS.find((count) => count.way === way)!.games;
const BAR_WIDTH = 470;
/** Shorter than on the page, which has more room. */
const LABELS: Record<Way, string> = {
  chance: "Chance",
  playful: "Something playful",
  pick: "The players pick someone",
  nobody: "Nobody: all play at once",
  game: "The game’s own pieces",
  youngest: "The youngest",
  silent: "It doesn’t say",
  oldest: "The oldest",
};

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
          padding: "48px 56px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 460, gap: 24 }}>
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
            Who goes first in board games?
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, color: "#525b6c" }}>
            {`In ${gamesWith("playful")} of ${RULES.length} rulebooks, it’s someone who last petted a cat, took a nap or the like. In only ${gamesWith("youngest")}, it’s the youngest.`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, width: BAR_WIDTH + 70 }}>
          {COUNTS.map(({ way, games }) => (
            <div key={way} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", fontSize: 22, color: "#1c2230" }}>{LABELS[way]}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: (games / COUNTS[0].games) * BAR_WIDTH,
                    height: 18,
                    borderRadius: "0 4px 4px 0",
                    background: way === "playful" || way === "youngest" ? "#c8553d" : "#c9c3b9",
                  }}
                />
                <div style={{ display: "flex", fontSize: 22, color: "#1c2230" }}>{`${games}`}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
