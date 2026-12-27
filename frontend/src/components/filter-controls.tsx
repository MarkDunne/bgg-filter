"use client";

import { useState } from "react";
import { Game, Filters, ParetoFilter, SortBy, SortOrder, YearFilter } from "@/types/game";
import {
  VALID_PLAY_TIMES,
  YEAR_FILTER_OPTIONS,
  createDefaultFilters,
  effectiveTier,
} from "@/lib/filter-games";
import { GameSearch } from "@/lib/search-games";
import { PRESETS, togglePreset } from "@/lib/presets";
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
import { GameAnchorPicker } from "./game-anchor-picker";
import { Check, Search, RotateCcw, X, Sparkles } from "lucide-react";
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
  hasActive: boolean;
  isRecalculated: boolean;
  categories: string[];
  mechanics: string[];
  ratingBounds: [number, number];
  gameCount: number;
  totalCount: number;
}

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
  hasActive,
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
    <div className="rounded-xl border bg-card/95 shadow-xs p-4 space-y-3.5">
      {/* Row 1: Quick presets + result counter + reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground mr-1">Quick views:</span>
          {PRESETS.map((preset) => {
            const active = preset.isActive(filters);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onChange(togglePreset(filters, preset, defaults, createDefaultFilters(ratingBounds)));
                  onTrack("preset_applied", { preset: preset.id, active: !active });
                }}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer border",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-muted/50 text-foreground/80 border-transparent hover:bg-accent hover:text-accent-foreground"
                )}
              >
                {active && <Check className="h-3 w-3" aria-hidden="true" />}
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Stays one line on phones, so that the filters below it never jump */}
        <div className="flex min-h-7 flex-wrap items-center gap-2 ml-auto">
          {isRecalculated && (
            <span
              className="hidden sm:inline-flex items-center gap-1 text-[11px] text-primary/90 bg-primary/8 px-2 py-0.5 rounded-full"
              title="Goldilocks Scores are dynamically recalculated for your active filters"
            >
              <Sparkles className="h-3 w-3" />
              Scores tailored to filter
            </span>
          )}
          <span
            className="text-xs font-medium text-muted-foreground tabular-nums bg-muted/60 px-2.5 py-1 rounded-full"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <strong className="text-foreground">{gameCount}</strong> of {totalCount} games
          </span>
          {hasActive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Row 2: Main controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-10 gap-3 items-end">
        {/* Search */}
        <div className="xl:col-span-2 space-y-1">
          <label htmlFor="game-search" className="text-xs font-medium text-muted-foreground">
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
              className="pl-8 pr-7 h-9 bg-background/60"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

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
            <SelectTrigger className="w-full h-9 bg-background/60" aria-labelledby="pareto-label">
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
          <div className="flex items-center justify-between gap-1">
            <label id="players-label" className="text-xs font-medium text-muted-foreground">
              Players
            </label>
            {filters.playerCount !== null && (
              <div className="inline-flex rounded-md border border-border bg-muted/50 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => handleBestOnly(false)}
                  className={cn(
                    "px-1.5 py-0.2 rounded-xs transition-colors cursor-pointer",
                    !filters.bestPlayersOnly
                      ? "bg-card text-foreground font-medium shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Rec
                </button>
                <button
                  type="button"
                  onClick={() => handleBestOnly(true)}
                  className={cn(
                    "px-1.5 py-0.2 rounded-xs transition-colors cursor-pointer",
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
            <SelectTrigger className="w-full h-9 bg-background/60" aria-labelledby="players-label">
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
            <SelectTrigger className="w-full h-9 bg-background/60" aria-labelledby="time-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any length</SelectItem>
              {VALID_PLAY_TIMES.map((mins) => (
                <SelectItem key={mins} value={mins.toString()}>
                  ≤ {mins} min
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
            <SelectTrigger className="w-full h-9 bg-background/60" aria-labelledby="year-label">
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
          <label className="text-xs font-medium text-muted-foreground">Category</label>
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
            placeholder="Any category"
            className="w-full h-9 bg-background/60"
          />
        </div>

        {/* Mechanics */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Mechanic</label>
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
            placeholder="Any mechanic"
            className="w-full h-9 bg-background/60"
          />
        </div>

        {/* Sort */}
        <div className="xl:col-span-2 space-y-1">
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
            <SelectTrigger className="w-full h-9 bg-background/60" aria-labelledby="sort-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {isSearching && <SelectItem value="closest-title">Closest title first</SelectItem>}
              {anchorGame && (
                <SelectItem value="similarity-desc">Most like {anchorGame.name}</SelectItem>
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
      </div>

      {/* Row 3: Range Sliders + Game Weight Calibrator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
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
            className="flex-1 min-w-[120px] touch-pan-x"
            aria-labelledby="complexity-label"
            aria-valuetext={`${displayedComplexity[0].toFixed(1)} to ${displayedComplexity[1].toFixed(1)}`}
          />
          <span className="text-xs font-mono tabular-nums text-foreground/80 w-18 text-right shrink-0">
            {displayedComplexity[0].toFixed(1)} – {displayedComplexity[1].toFixed(1)}
          </span>
          <GameAnchorPicker
            games={games}
            searchGames={searchGames}
            anchorGame={anchorGame}
            onSelect={onAnchorSelect}
            onClear={onAnchorClear}
          />
        </div>

        <div className="flex items-center gap-3">
          <label
            id="rating-label"
            className="text-xs font-medium text-muted-foreground whitespace-nowrap w-20"
          >
            BGG Rating
          </label>
          <Slider
            value={displayedRating}
            onValueChange={(v) => setDragRating(v as [number, number])}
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
            className="flex-1 touch-pan-x"
            aria-labelledby="rating-label"
            aria-valuetext={`${displayedRating[0].toFixed(1)} to ${displayedRating[1].toFixed(1)}`}
          />
          <span className="text-xs font-mono tabular-nums text-foreground/80 w-18 text-right shrink-0">
            {displayedRating[0].toFixed(1)} – {displayedRating[1].toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}
