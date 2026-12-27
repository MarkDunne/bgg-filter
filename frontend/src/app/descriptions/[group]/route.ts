import rawGames from "@/data/games.json";
import { DESCRIPTION_GROUPS, descriptionGroup, type Descriptions } from "@/lib/descriptions";

// Written once, when the site is built
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: DESCRIPTION_GROUPS }, (_, group) => ({ group: String(group) }));
}

export async function GET(_: Request, { params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  const descriptions: Descriptions = Object.fromEntries(
    rawGames
      .filter((game) => descriptionGroup(game.id) === Number(group))
      .map((game) => [game.id, game.description])
  );
  return Response.json(descriptions, { headers: { "X-Robots-Tag": "noindex" } });
}
