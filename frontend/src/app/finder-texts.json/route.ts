import FINDER_GAMES from "@/data/finder-games.json";
import type { GameTexts } from "@/hooks/use-game-text";

// Written once, when the site is built
export const dynamic = "force-static";

export function GET() {
  const texts: GameTexts = Object.fromEntries(
    FINDER_GAMES.map(({ name, line, why }) => [name, { line, why }])
  );
  return Response.json(texts, { headers: { "X-Robots-Tag": "noindex" } });
}
