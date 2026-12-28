import { ImageResponse } from "next/og";
import FINDER_GAMES from "@/data/finder-games.json";
import { playersText, timeText, type FinderGame } from "@/lib/evening-finder";
import { readSentGames } from "@/lib/sent-games";

/** The picture that a chat shows above the address. It names the games, so nobody has to open it. */
export function GET(request: Request) {
  const { games } = readSentGames(new URL(request.url).search, FINDER_GAMES as FinderGame[]);
  if (games.length === 0) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#faf7f2",
          padding: "44px 64px",
        }}
      >
        <div style={{ display: "flex", fontSize: 52, letterSpacing: "-0.03em", color: "#1c2230" }}>
          Which game should we play?
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {games.map(({ number, match: { game } }) => (
            <div
              key={number}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                background: "#c8553d",
                borderRadius: 20,
                padding: "16px 30px",
                color: "#ffffff",
              }}
            >
              <div style={{ display: "flex", fontSize: 60, width: 44 }}>{number}</div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ display: "flex", fontSize: game.name.length > 34 ? 32 : 42, lineHeight: 1.2 }}>
                  {game.name}
                </div>
                <div style={{ display: "flex", fontSize: 26 }}>
                  {`${playersText(game)}, ${timeText(game)}`}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#b0452f" }}>FindMeABoardgame.com</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
    }
  );
}
