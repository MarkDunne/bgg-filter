import { use } from "react";
import type { FinderGame } from "@/lib/evening-finder";

/** The finder's two longer texts about each game, by its name. */
export type GameTexts = Record<string, Pick<FinderGame, "line" | "why">>;

let loaded: GameTexts | undefined;

/** Tries again until it works, after 1, 2, 4, 8 … seconds. */
async function fetchTexts(wait = 1000): Promise<GameTexts> {
  try {
    const response = await fetch("/finder-texts.json");
    if (!response.ok) throw new Error(`The finder's texts answered ${response.status}`);
    return (loaded = await response.json());
  } catch {
    await new Promise((resolve) => window.setTimeout(resolve, wait));
    return fetchTexts(wait * 2);
  }
}

/**
 * Starts as soon as the finder's script runs. By then the questions wait for nothing from the network.
 * In an A/B test, visitors with either version fetch that script, so they all load the same.
 */
const loading = typeof window === "undefined" ? null : fetchTexts();

/**
 * The server has the texts with the other facts. The browser's copy of those comes without them
 * (next.config.ts), so there this waits for them, and needs a <Suspense> around it.
 */
export function useGameText(game: FinderGame, part: "line" | "why"): string {
  return game[part] ?? (loaded ?? (loading && use(loading)))?.[game.name]?.[part] ?? "";
}
