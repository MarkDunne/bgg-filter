import { ImageResponse } from "next/og";
import FINDER_GAMES from "@/data/finder-games.json";
import { playersText, timeText, type FinderGame } from "@/lib/evening-finder";
import { buildOwnList, findOwnListPage, OWN_LIST_PAGES } from "@/lib/own-lists";

export const alt = "The question this page answers, and three games to start with.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return OWN_LIST_PAGES.map(({ slug }) => ({ slug }));
}

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const page = findOwnListPage((await params).slug)!;
  const { start } = buildOwnList(page, FINDER_GAMES as FinderGame[]);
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
        <div style={{ display: "flex", flexDirection: "column", width: 540, gap: 24 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#b0452f" }}>FindMeABoardgame.com</div>
          <div
            style={{
              display: "flex",
              fontSize: 62,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#1c2230",
            }}
          >
            {page.h1}
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, color: "#525b6c" }}>
            Three to start with, and why.
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 480, gap: 20 }}>
          {start.map(({ game }) => (
            <div
              key={game.name}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                background: "#c8553d",
                borderRadius: 20,
                padding: "24px 30px",
                color: "#ffffff",
              }}
            >
              <div style={{ display: "flex", fontSize: 32, lineHeight: 1.2 }}>{game.name}</div>
              <div style={{ display: "flex", fontSize: 23 }}>
                {`${playersText(game)}, ${timeText(game)}`}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
