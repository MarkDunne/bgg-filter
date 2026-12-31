/**
 * On a phone, each game in a list is a card with its figures in three columns. With large text the
 * names of the figures don't fit beside each other, so there are two columns, and then one with
 * each name beside its figure. The box around the list has to be a `@container`. Its width is
 * measured in its own lines (24px with normal text), which also grow when only the letters do.
 */
export const FIGURE_GRID = "grid grid-cols-3 @max-[9.4lh]:grid-cols-2 @max-[7lh]:grid-cols-1";
export const FIGURE_LABEL = "block text-xs text-muted-foreground @max-[7lh]:inline sm:hidden";
