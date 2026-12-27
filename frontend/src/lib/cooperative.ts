import type { Game } from "@/types/game";

/*
 * BoardGameGeek labels a game "Cooperative Game" even if it has a traitor, or if playing together is
 * only a variant. A page or filter for cooperative games promises that everyone is on the same side,
 * so those games are left out here. The label itself is still shown on the game, as BoardGameGeek's.
 */

const COOPERATIVE = "Cooperative Game";

/** Playing together isn't the main way to play these. It's a variant, an extra mode or one of two. */
export const MAINLY_COMPETITIVE = new Map([
  [284653, "Mind MGMT"], // One against the rest
  [230253, "Star Realms: Frontiers"],
  [141572, "Paperback"],
  [422780, "Mistborn: The Deckbuilding Game"],
  [262211, "Cloudspire"],
  [96848, "Mage Knight Board Game"],
  [248562, "Mage Knight: Ultimate Edition"],
  [337627, "Voidfall"],
  [367966, "Endeavor: Deep Sea"],
  [307305, "Bullet"],
  [699, "HeroQuest"], // One against the rest
]);

/**
 * Labels that say, or make it likely, that players are opponents. The data changes every week, so
 * they also keep out a game that joins later, until someone has checked it.
 */
const SIGNS_OF_OPPONENTS = [
  "Semi-Cooperative Game",
  "Traitor Game",
  "One vs. Many",
  "Hidden Roles",
  "Team-Based Game",
  "Take That",
  "Race",
  "End Game Bonuses",
  "Hidden Victory Points",
  "Auction / Bidding",
  "Betting and Bluffing",
  "Negotiation",
];

/** Checked in the rules: cooperative in the normal game, although a label above suggests otherwise. */
export const COOPERATIVE_AFTER_ALL = new Map([
  [205059, "Mansions of Madness: Second Edition"], // One team, though a card can change a player's aim
  [146652, "Legendary Encounters: An Alien Deck Building Game"], // The traitor is optional
  [214887, "CO₂: Second Chance"], // The rules teach the cooperative game first
  [336382, "Marvel United: X-Men"], // One player as the villain is an optional mode
  [338834, "MicroMacro: Crime City – Full House"], // All players are one team
]);

export function isCooperative(game: Game): boolean {
  return (
    game.mechanics.includes(COOPERATIVE) &&
    !MAINLY_COMPETITIVE.has(game.id) &&
    (COOPERATIVE_AFTER_ALL.has(game.id) ||
      !SIGNS_OF_OPPONENTS.some((label) => game.mechanics.includes(label)))
  );
}

/** Whether a game belongs on the page and in the filter for a mechanic. */
export const hasMechanic = (game: Game, mechanic: string) =>
  mechanic === COOPERATIVE ? isCooperative(game) : game.mechanics.includes(mechanic);
