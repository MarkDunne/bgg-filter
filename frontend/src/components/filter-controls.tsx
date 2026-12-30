"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Game, Filters, ParetoFilter, SortBy, SortOrder, YearFilter } from "@/types/game";
import {
  VALID_PLAY_TIMES,
  YEAR_FILTER_OPTIONS,
  createDefaultFilters,
  effectiveTier,
} from "@/lib/filter-games";
import { GameSearch } from "@/lib/search-games";
import { PRESETS, togglePreset } from "@/lib/presets";
import { ActiveFilter, activeFilters } from "@/lib/active-filters";
import { track } from "@/lib/analytics";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { ButtonText, ChangingText } from "./changing-text";
import { GameAnchorPicker } from "./game-anchor-picker";
import { Check, Search, RotateCcw, SlidersHorizontal, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Properties } from "posthog-js";

interface FilterControlsProps {
  games: Game[];
  searchGames: GameSearch;
  /** False in the served HTML, until the scripts have loaded. */
  isReady: boolean;
  filters: Filters;
  defaults: Filters;
  anchorGame: Game | null;
  onAnchorSelect: (game: Game) => void;
  onAnchorClear: () => void;
  onSearch: (text: string) => void;
  onChange: (filters: Filters) => void;
  onReset: () => void;
  /** Reports a change to the filters, with the number of games it leaves. */
  onTrack: (event: string, properties: Properties) => void;
  /** Moves to the list, once the phone's filter panel has closed. */
  onShowResults: () => void;
  hasActive: boolean;
  /** Only the shortlist is listed, whatever the filters say. */
  isShortlistShown: boolean;
  isRecalculated: boolean;
  categories: string[];
  mechanics: string[];
  ratingBounds: [number, number];
  gameCount: number;
  totalCount: number;
}

/**
 * The filters stand in one row from `xl` on. Each column has the width, in pixels at 1,280, that
 * its usual texts need: search, tier, players, time, year, category, mechanic and sorting.
 */
const ONE_ROW =
  "xl:grid-cols-[minmax(0,168fr)_minmax(0,164fr)_minmax(0,134fr)_minmax(0,112fr)_minmax(0,102fr)_minmax(0,105fr)_minmax(0,105fr)_minmax(0,226fr)]";

/** From `lg` on, the text of a select has as much room as that of the category beside it. */
const SELECT_STYLE = "w-full h-9 bg-background/60 lg:gap-1 lg:px-2.5";

function GameCount({
  count,
  total,
  className,
}: {
  count: number;
  total: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-xs font-medium text-muted-foreground tabular-nums sm:bg-muted/60 sm:px-2.5 py-1 rounded-full",
        className
      )}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {/* A browser's translator moves the count within the sentence, so a new count takes a new one */}
      <span key={count}>
        <strong className="text-foreground">{count}</strong> of {total} games
      </span>
    </span>
  );
}

function ResetButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className={cn("px-2 text-xs text-muted-foreground hover:text-foreground", className)}
    >
      <RotateCcw className="h-3 w-3 mr-1" />
      Reset
    </Button>
  );
}

/**
 * On phones (below `sm`), the quick views, the search and what is on stay in view, and the other
 * filters open under the search. There the wrappers have no box of their own (`contents`), so the
 * search can stay at the top of the screen for as long as the list goes on.
 */
export function FilterControls({
  games,
  searchGames,
  isReady,
  filters,
  defaults,
  anchorGame,
  onAnchorSelect,
  onAnchorClear,
  onSearch,
  onChange,
  onReset,
  onTrack,
  onShowResults,
  hasActive,
  isShortlistShown,
  isRecalculated,
  categories,
  mechanics,
  ratingBounds,
  gameCount,
  totalCount,
}: FilterControlsProps) {
  // Only tracks active slider drag; null means display committed filter value directly
  const [dragComplexity, setDragComplexity] = useState<[number, number] | null>(null);
  const [dragRating, setDragRating] = useState<[number, number] | null>(null);

  const displayedComplexity = dragComplexity ?? filters.complexityRange;
  const displayedRating = dragRating ?? filters.ratingRange;
  const tier = effectiveTier(filters);
  const isSearching = filters.search.trim() !== "";
  const isNearTierOff = effectiveTier({ ...filters, paretoFilter: "pareto-and-near" }) === "all";

  const noFilters = createDefaultFilters(ratingBounds);
  // During a search of all games, the game to match is set aside like every other filter
  const anchorName = filters.likeGameId !== null && anchorGame ? anchorGame.name : null;
  const active = isShortlistShown ? [] : activeFilters(filters, noFilters, anchorName);

  // Only phones have a panel. Wider screens always show what is in it.
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);
  const filtersButtonRef = useRef<HTMLButtonElement>(null);

  const togglePanel = () => {
    flushSync(() => setIsPanelOpen(!isPanelOpen));
    // Sent at once: onTrack waits until the list changes, which this doesn't do
    track("filter_panel_toggled", { open: !isPanelOpen });
    // Far down the list, the search is in view and the place where the panel opens isn't
    const panel = panelRef.current;
    const bar = searchBarRef.current;
    if (!isPanelOpen && panel && bar) {
      const isAbove = panel.getBoundingClientRect().top < bar.getBoundingClientRect().bottom;
      if (isAbove) panel.scrollIntoView();
    }
  };

  const closePanel = () => {
    flushSync(() => setIsPanelOpen(false));
    track("filter_panel_toggled", { open: false });
    onShowResults();
  };

  const removeFilter = (filter: ActiveFilter) => {
    if (filter.key === "likeGameId") onAnchorClear();
    else onChange({ ...filters, ...filter.off });
    onTrack("filter_removed", { filter_type: filter.key });
    filtersButtonRef.current?.focus({ preventScroll: true }); // The pressed button is gone
  };

  const handleBestOnly = (bestPlayersOnly: boolean) => {
    if (bestPlayersOnly === filters.bestPlayersOnly) return;
    onChange({ ...filters, bestPlayersOnly });
    onTrack("best_players_toggled", {
      best_only: bestPlayersOnly,
      player_count: filters.playerCount,
      method: "switch",
    });
  };

  return (
    <div className="max-sm:contents flex flex-col gap-3.5 rounded-xl border bg-card/95 shadow-xs p-4">
      {/* Row 1: Quick presets + result counter + reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:pb-3 sm:border-b border-border/70">
        <div className="flex flex-wrap items-center gap-1.5 max-[391px]:gap-x-1">
          <span className="max-lg:sr-only text-xs font-medium text-muted-foreground mr-1">
            Quick views:
          </span>
          {PRESETS.map((preset) => {
            const active = preset.isActive(filters);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onChange(togglePreset(filters, preset, defaults, noFilters));
                  onTrack("preset_applied", { preset: preset.id, active: !active });
                }}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 max-[391px]:px-2 py-1 max-sm:min-h-9 rounded-full text-xs font-medium transition-colors cursor-pointer border",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-muted/50 max-sm:bg-card text-foreground/80 border-transparent max-sm:border-border hover:bg-accent hover:text-accent-foreground"
                )}
              >
                {active && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        {/* As tall without Reset as with it, so that the page never moves when it appears */}
        <div className="max-sm:hidden flex min-h-7 flex-wrap items-center gap-2 ml-auto">
          {isRecalculated && (
            <span
              className="inline-flex items-center gap-1 text-[11px] text-primary/90 bg-primary/8 px-2 py-0.5 rounded-full"
              title="Goldilocks Scores are dynamically recalculated for your active filters"
            >
              <Sparkles className="h-3 w-3" />
              Scores tailored to filter
            </span>
          )}
          <GameCount count={gameCount} total={totalCount} />
          {hasActive && <ResetButton onClick={onReset} className="h-7" />}
        </div>
      </div>

      {/* Row 2: Main controls */}
      <div
        className={cn("max-sm:contents grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end", ONE_ROW)}
      >
        {/* Search. With very large text the button goes below it, so that there is room to type. The
            bar would then cover a third of the screen, so it doesn't stick. */}
        <div
          ref={searchBarRef}
          className="max-sm:min-[17.5rem]:sticky top-0 max-sm:z-20 max-sm:-mx-3.5 max-sm:-my-2 max-sm:px-3.5 max-sm:py-2 max-sm:bg-background flex max-[17.5rem]:flex-wrap gap-2"
        >
          <div className="flex-1 max-[17.5rem]:basis-full min-w-0 space-y-1">
            <label
              htmlFor="game-search"
              className="max-sm:sr-only text-xs font-medium text-muted-foreground"
            >
              Search
            </label>
            <div className="relative">
              <Search
                className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="game-search"
                type="text"
                placeholder="Search by title..."
                value={filters.search}
                readOnly={!isReady} // What is typed before the scripts have loaded would be lost
                onChange={(e) => onSearch(e.target.value)}
                className="pl-8 pr-7 h-9 max-sm:h-11 bg-background/60 max-sm:bg-card"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 max-sm:right-0 max-sm:p-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <Button
            ref={filtersButtonRef}
            type="button"
            variant="outline"
            aria-expanded={isPanelOpen}
            aria-controls="more-filters"
            onClick={togglePanel}
            className="sm:hidden h-11 bg-card"
          >
            <SlidersHorizontal aria-hidden="true" />
            Filters{" "}
            {active.length > 0 && (
              <span
                key={active.length}
                className="inline-flex min-w-5 justify-center rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground tabular-nums"
              >
                <span>{active.length}</span>
                <span className="sr-only"> on</span>
              </span>
            )}
          </Button>
        </div>

        {/* The other filters: on phones a panel that the button above opens. With large text
            (narrower than 20rem) they stand in one column, or it would be wider than the screen. */}
        <div
          id="more-filters"
          ref={panelRef}
          className={cn(
            isPanelOpen
              ? "max-sm:grid grid-cols-2 max-[20rem]:grid-cols-1 gap-3 items-end max-sm:rounded-xl max-sm:border max-sm:bg-card max-sm:p-3.5"
              : "max-sm:hidden",
            "sm:contents"
          )}
        >
          {/* Goldilocks Tier */}
          <div className="space-y-1">
            <label id="pareto-label" className="text-xs font-medium text-muted-foreground">
              Goldilocks Tier
            </label>
            <Select
              value={tier}
              onValueChange={(value: ParetoFilter) => {
                onChange({ ...filters, paretoFilter: value });
                onTrack("filter_applied", { filter_type: "pareto", filter_value: value });
              }}
            >
              <SelectTrigger className={SELECT_STYLE} aria-labelledby="pareto-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pareto-only">Goldilocks #1 only</SelectItem>
                <SelectItem
                  value="pareto-and-near"
                  disabled={isNearTierOff}
                >
                  Goldilocks & Near
                </SelectItem>
                <SelectItem value="all">All matching</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Player count + Best-only inline toggle */}
          <div className="space-y-1">
            <div className="flex max-[20rem]:flex-wrap items-center justify-between gap-1">
              <label id="players-label" className="text-xs font-medium text-muted-foreground">
                Players
              </label>
              {filters.playerCount !== null && (
                <div className="inline-flex rounded-md border border-border bg-muted/50 p-0.5 text-[10px] max-sm:text-xs">
                  <button
                    type="button"
                    aria-pressed={!filters.bestPlayersOnly}
                    onClick={() => handleBestOnly(false)}
                    className={cn(
                      "px-1.5 max-sm:px-2.5 py-0.2 max-sm:py-1 rounded-xs transition-colors cursor-pointer",
                      !filters.bestPlayersOnly
                        ? "bg-card text-foreground font-medium shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Rec
                  </button>
                  <button
                    type="button"
                    aria-pressed={filters.bestPlayersOnly}
                    onClick={() => handleBestOnly(true)}
                    className={cn(
                      "px-1.5 max-sm:px-2.5 py-0.2 max-sm:py-1 rounded-xs transition-colors cursor-pointer",
                      filters.bestPlayersOnly
                        ? "bg-primary text-primary-foreground font-medium shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Best
                  </button>
                </div>
              )}
            </div>
            <Select
              value={filters.playerCount?.toString() ?? "any"}
              onValueChange={(value) => {
                const playerCount = value === "any" ? null : parseInt(value, 10);
                onChange({
                  ...filters,
                  playerCount,
                  bestPlayersOnly: playerCount === null ? false : filters.bestPlayersOnly,
                });
                onTrack("player_count_filtered", { player_count: playerCount });
              }}
            >
              <SelectTrigger className={SELECT_STYLE} aria-labelledby="players-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any count</SelectItem>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <SelectItem key={n} value={n.toString()}>
                    {n === 1 ? "1 player (Solo)" : `${n} players`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Max Play Time */}
          <div className="space-y-1">
            <label id="time-label" className="text-xs font-medium text-muted-foreground">
              Max Time
            </label>
            <Select
              value={filters.maxPlayTime?.toString() ?? "any"}
              onValueChange={(value) => {
                const maxPlayTime = value === "any" ? null : parseInt(value, 10);
                onChange({ ...filters, maxPlayTime });
                onTrack("filter_applied", {
                  filter_type: "max_play_time",
                  max_minutes: maxPlayTime,
                });
              }}
            >
              <SelectTrigger className={SELECT_STYLE} aria-labelledby="time-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any length</SelectItem>
                {VALID_PLAY_TIMES.map((mins) => (
                  <SelectItem key={mins} value={mins.toString()}>
                    {`${mins} min`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Release Year */}
          <div className="space-y-1">
            <label id="year-label" className="text-xs font-medium text-muted-foreground">
              Released
            </label>
            <Select
              value={filters.yearFilter}
              onValueChange={(value: YearFilter) => {
                onChange({ ...filters, yearFilter: value });
                onTrack("filter_applied", {
                  filter_type: "year",
                  filter_value: value,
                });
              }}
            >
              <SelectTrigger className={SELECT_STYLE} aria-labelledby="year-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEAR_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Categories */}
          <div className="space-y-1">
            <label id="category-label" className="text-xs font-medium text-muted-foreground">
              Category
            </label>
            <MultiSelect
              options={categories}
              selected={filters.categories}
              onChange={(next) => {
                onChange({ ...filters, categories: next });
                onTrack("category_filter_changed", {
                  category_count: next.length,
                  names: next,
                });
              }}
              placeholder="Any"
              searchPlaceholder="Search categories…"
              aria-labelledby="category-label"
              className="w-full h-9 bg-background/60"
            />
          </div>

          {/* Mechanics */}
          <div className="space-y-1">
            <label id="mechanic-label" className="text-xs font-medium text-muted-foreground">
              Mechanic
            </label>
            <MultiSelect
              options={mechanics}
              selected={filters.mechanics}
              onChange={(next) => {
                onChange({ ...filters, mechanics: next });
                onTrack("mechanic_filter_changed", {
                  mechanic_count: next.length,
                  names: next,
                });
              }}
              placeholder="Any"
              searchPlaceholder="Search mechanics…"
              aria-labelledby="mechanic-label"
              className="w-full h-9 bg-background/60"
            />
          </div>

          {/* Sort */}
          <div className="max-sm:col-span-full space-y-1">
            <label id="sort-label" className="text-xs font-medium text-muted-foreground">
              Sort By
            </label>
            <Select
              value={isSearching ? "closest-title" : `${filters.sortBy}-${filters.sortOrder}`}
              disabled={isSearching}
              onValueChange={(value) => {
                const [sortBy, sortOrder] = value.split("-") as [SortBy, SortOrder];
                onChange({ ...filters, sortBy, sortOrder });
                onTrack("sort_changed", { sort_by: sortBy, sort_order: sortOrder });
              }}
            >
              <SelectTrigger className={SELECT_STYLE} aria-labelledby="sort-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {isSearching && <SelectItem value="closest-title">Closest title first</SelectItem>}
                {anchorGame && (
                  <SelectItem value="similarity-desc">{`Most like ${anchorGame.name}`}</SelectItem>
                )}
                <SelectItem value="pareto-desc">Goldilocks Score (best first)</SelectItem>
                <SelectItem value="bayesaverage-desc">Rating (high → low)</SelectItem>
                <SelectItem value="bayesaverage-asc">Rating (low → high)</SelectItem>
                <SelectItem value="complexity-asc">Complexity (light → heavy)</SelectItem>
                <SelectItem value="complexity-desc">Complexity (heavy → light)</SelectItem>
                <SelectItem value="yearpublished-desc">Newest first</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Row 3: Range Sliders + Game Weight Calibrator */}
          <div className="col-span-full sm:mt-1.5 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <label
                id="complexity-label"
                className="text-xs font-medium text-muted-foreground whitespace-nowrap w-20"
              >
                Complexity
              </label>
              <Slider
                value={displayedComplexity}
                onValueChange={(v) => setDragComplexity(v as [number, number])}
                onPointerCancel={() => setDragComplexity(null)} // The finger scrolls the page instead
                onValueCommit={(v) => {
                  const range = v as [number, number];
                  setDragComplexity(null);
                  onChange({ ...filters, complexityRange: range });
                  onTrack("filter_applied", {
                    filter_type: "complexity",
                    min_value: range[0],
                    max_value: range[1],
                  });
                }}
                min={1}
                max={5}
                step={0.1}
                className="flex-1 min-w-[120px] touch-pan-y"
                label="Complexity"
              />
              <ChangingText className="text-xs font-mono tabular-nums text-foreground/80 w-18 text-right shrink-0">
                {displayedComplexity.map((end) => end.toFixed(1)).join(" – ")}
              </ChangingText>
              <GameAnchorPicker
                games={games}
                searchGames={searchGames}
                anchorGame={anchorGame}
                onSelect={(game) => {
                  flushSync(() => setIsPanelOpen(false));
                  onAnchorSelect(game);
                }}
                onClear={onAnchorClear}
              />
            </div>

            <div className="flex max-[20rem]:flex-wrap items-center gap-3">
              <label
                id="rating-label"
                className="text-xs font-medium text-muted-foreground whitespace-nowrap w-20"
              >
                BGG Rating
              </label>
              <Slider
                value={displayedRating}
                onValueChange={(v) => setDragRating(v as [number, number])}
                onPointerCancel={() => setDragRating(null)}
                onValueCommit={(v) => {
                  const range = v as [number, number];
                  setDragRating(null);
                  onChange({ ...filters, ratingRange: range });
                  onTrack("filter_applied", {
                    filter_type: "rating",
                    min_value: range[0],
                    max_value: range[1],
                  });
                }}
                min={ratingBounds[0]}
                max={ratingBounds[1]}
                step={0.1}
                className="flex-1 max-[20rem]:min-w-[120px] touch-pan-y"
                label="BGG Rating"
              />
              <ChangingText className="text-xs font-mono tabular-nums text-foreground/80 w-18 text-right shrink-0">
                {displayedRating.map((end) => end.toFixed(1)).join(" – ")}
              </ChangingText>
            </div>
          </div>

          <Button type="button" onClick={closePanel} className="col-span-full h-11 sm:hidden">
            <ButtonText>
              {gameCount === 0
                ? "Close filters"
                : `Show ${gameCount.toLocaleString()} ${gameCount === 1 ? "game" : "games"}`}
            </ButtonText>
          </Button>
        </div>
      </div>

      {/* Phones: what is on, while the panel hides it */}
      <div data-served-list className="sm:hidden flex flex-wrap items-center gap-1.5">
        <GameCount count={gameCount} total={totalCount} className="mr-1" />
        {active
          .filter((filter) => !filter.isQuickView)
          .map((filter) => (
            <button
              key={`${filter.key} ${filter.label}`}
              type="button"
              aria-label={`Remove filter: ${filter.label}`}
              onClick={() => removeFilter(filter)}
              className="inline-flex items-center gap-1 h-8 max-w-full rounded-full border border-primary/30 bg-primary/10 px-2.5 text-xs font-medium text-foreground cursor-pointer"
            >
              <span className="truncate">{filter.label}</span>
              <X className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            </button>
          ))}
        {hasActive && <ResetButton onClick={onReset} className="h-8" />}
      </div>
    </div>
  );
}
