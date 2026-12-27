/**
 * Keeps the long and unused fields of games.json out of the browser's copy, which every visitor
 * downloads. See `turbopack.rules` in next.config.ts. The descriptions, two thirds of the file,
 * come from /descriptions when a game is opened.
 */
const LEFT_OUT = new Set(["description", "average", "types"]);

module.exports = function slimGames(source) {
  return JSON.stringify(
    JSON.parse(source).map((game) =>
      Object.fromEntries(Object.entries(game).filter(([field]) => !LEFT_OUT.has(field)))
    )
  );
};
