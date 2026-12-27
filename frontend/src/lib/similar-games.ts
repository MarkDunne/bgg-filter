import type { Game } from "@/types/game";

const traitsOf = (game: Game) => new Set([...game.categories, ...game.mechanics]);

const MAX_SIMILAR = 40;

/**
 * Compares games by the mechanics and categories they share, from 0 to 1. A rare trait counts for
 * more than a common one: sharing "Trading" says more than sharing "Dice Rolling".
 */
export function createSimilarity(games: Game[]): (a: Game, b: Game) => number {
  const counts = new Map<string, number>();
  for (const game of games) {
    for (const trait of traitsOf(game)) counts.set(trait, (counts.get(trait) ?? 0) + 1);
  }
  const weigh = (traits: string[]) =>
    traits.reduce((sum, trait) => sum + Math.log(games.length / (counts.get(trait) ?? 1)), 0);

  return (a, b) => {
    const traitsA = [...traitsOf(a)];
    const traitsB = traitsOf(b);
    const shared = weigh(traitsA.filter((trait) => traitsB.has(trait)));
    const total = weigh(traitsA) + weigh([...traitsB]) - shared;
    return total === 0 ? 0 : shared / total;
  };
}

/** The candidates most like a game, closest first, among those that suit the group it is best for. */
export function findSimilarGames(games: Game[], like: Game, candidates: Game[]): Game[] {
  const similarity = createSimilarity(games);
  const groupSizes = like.bestwith.length > 0 ? like.bestwith : like.recommendedwith;
  return candidates
    .filter(
      (game) =>
        game.id !== like.id && groupSizes.some((count) => game.recommendedwith.includes(count))
    )
    .map((game) => ({ game, score: similarity(like, game) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.game.bayesaverage - a.game.bayesaverage)
    .slice(0, MAX_SIMILAR)
    .map(({ game }) => game);
}
