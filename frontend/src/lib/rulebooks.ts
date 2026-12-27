/** The average silent reading speed of adults for non-fiction in English: https://doi.org/10.1016/j.jml.2019.104047 */
export const WORDS_PER_MINUTE = 238;

export const RULEBOOKS_PATH = "/how-long-are-board-game-rulebooks";

/** Names the only games above the 100% line, on the chart and the share picture. A test checks it. */
export const LONGER_TO_READ = "both The\u00a0Crew games";

/** One entry of src/data/rulebooks.json. How the words are counted is in the README. */
export interface Rulebook {
  name: string;
  /** Rounded to ten. */
  words: number;
  /**
   * The playing time of the game that `words` is counted for: from and to, or minutes for each
   * player. The rulebook's own time comes first, then the publisher's or the distributor's page.
   */
  minMinutes?: number;
  maxMinutes?: number;
  minutesEach?: number;
  maxPlayers?: number;
  /** The publisher's own file. */
  rulebook: string;
  timeSource: string;
  /** Counted from a scan, so a little less exact. */
  scan?: boolean;
  note?: string;
}

export interface RulebookRow extends Rulebook {
  readMinutes: number;
  /** The longest time given. */
  playMinutes: number;
  /** Reading time as a part of `playMinutes`. */
  share: number;
}

export function toRow(book: Rulebook): RulebookRow {
  const playMinutes = book.maxMinutes ?? book.minutesEach! * book.maxPlayers!;
  const readMinutes = book.words / WORDS_PER_MINUTE;
  return { ...book, readMinutes, playMinutes, share: readMinutes / playMinutes };
}

export const SORT_KEYS = ["name", "words", "readMinutes", "playMinutes", "share"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export function sortRows(rows: RulebookRow[], key: SortKey, descending: boolean): RulebookRow[] {
  const direction = descending ? -1 : 1;
  return [...rows].sort((a, b) => {
    const order =
      key === "name" ? a.name.localeCompare(b.name, "en") : (a[key] as number) - (b[key] as number);
    return order * direction || a.name.localeCompare(b.name, "en");
  });
}

/** The middle value, or the mean of the two middle ones. */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(middle)] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function playText(book: Rulebook): string {
  if (book.minutesEach) return `${book.minutesEach} a player`;
  return book.minMinutes === book.maxMinutes
    ? `${book.maxMinutes}`
    : `${book.minMinutes}–${book.maxMinutes}`;
}

export const wholeMinutes = (minutes: number) => Math.max(1, Math.round(minutes));
export const percentText = (share: number) => `${Math.round(share * 100)}%`;
