/**
 * The descriptions are served in this many files of about 10 KB each. One file for all would take
 * a slow phone seconds to load, and one for each game would make 1,000 files.
 */
export const DESCRIPTION_GROUPS = 50;

export const descriptionGroup = (gameId: number) => gameId % DESCRIPTION_GROUPS;

/** Descriptions by game ID. */
export type Descriptions = Record<string, string>;
