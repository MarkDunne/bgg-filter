import { useState, useRef, useCallback } from "react";
import posthog from "posthog-js";

export function useGameSelection() {
  const [hoveredGame, setHoveredGame] = useState<number | null>(null);
  const [pinnedGame, setPinnedGame] = useState<number | null>(null);
  const [mobileSelectedGame, setMobileSelectedGame] = useState<number | null>(null);
  const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());

  const activeGameId = hoveredGame ?? pinnedGame;

  const setRowRef = useCallback((id: number, el: HTMLTableRowElement | null) => {
    if (el) {
      rowRefs.current.set(id, el);
    } else {
      rowRefs.current.delete(id);
    }
  }, []);

  const handleHover = useCallback((id: number | null) => {
    setHoveredGame(id);
  }, []);

  const handlePin = useCallback((id: number) => {
    setPinnedGame((prev) => (prev === id ? null : id));
    posthog.capture("game_selected", {
      game_id: id,
      selection_method: "click",
    });
  }, []);

  const handleMobileClick = useCallback((id: number) => {
    setMobileSelectedGame((prev) => {
      const next = prev === id ? null : id;
      if (next !== null) {
        posthog.capture("mobile_game_expanded", { game_id: id });
      }
      return next;
    });
  }, []);

  const handleScatterClick = useCallback((id: number) => {
    setPinnedGame(id);
    const row = rowRefs.current.get(id);
    if (row) {
      row.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    posthog.capture("scatter_plot_game_clicked", { game_id: id });
  }, []);

  return {
    hoveredGame,
    pinnedGame,
    activeGameId,
    mobileSelectedGame,
    setRowRef,
    handleHover,
    handlePin,
    handleMobileClick,
    handleScatterClick,
  };
}
