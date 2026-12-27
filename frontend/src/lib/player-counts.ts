import type { Game } from "@/types/game";

/**
 * Keeps the voted player counts that are also on the box. Voters can go beyond it: Arkham Horror:
 * The Card Game is for two at most, yet has votes for up to 12, because a second copy adds players.
 */
export function keepCountsOnBox(
  counts: number[],
  { min_players, max_players }: Pick<Game, "min_players" | "max_players">
): number[] {
  return counts.filter((count) => count >= min_players && count <= max_players);
}
