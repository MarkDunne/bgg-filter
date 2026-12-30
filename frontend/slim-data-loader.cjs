/**
 * Keeps the fields named in `leaveOut` out of the browser's copy of a file with games, which every
 * visitor downloads. See `turbopack.rules` in next.config.ts.
 */
module.exports = function slimData(source) {
  const leftOut = new Set(this.getOptions().leaveOut);
  return JSON.stringify(
    JSON.parse(source).map((game) =>
      Object.fromEntries(Object.entries(game).filter(([field]) => !leftOut.has(field)))
    )
  );
};
