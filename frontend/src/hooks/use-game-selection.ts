import { useState, useRef, useCallback } from "react";
import posthog from "posthog-js";
import { Game } from "@/types/game";
import { track } from "@/lib/analytics";

/** `games` is the list as shown. */
export function useGameSelection(games: Game[]) {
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

  const reportOpened = useCallback(
    (id: number, method: "row" | "card" | "chart") => {
      const index = games.findIndex((game) => game.id === id);
      track("game_opened", {
        game_id: id,
        game_name: games[index]?.name,
        method,
        list_position: index + 1,
      });
    },
    [games]
  );

  // game_opened replaces game_selected, mobile_game_expanded and scatter_plot_game_clicked. Those
  // three stay until 25 January 2027, so that the weekly numbers can move over without a gap.

  const handlePin = useCallback(
    (id: number) => {
      const isOpening = pinnedGame !== id;
      setPinnedGame(isOpening ? id : null);
      if (isOpening) reportOpened(id, "row");
      posthog.capture("game_selected", {
        game_id: id,
        selection_method: "click",
      });
    },
    [pinnedGame, reportOpened]
  );

  const handleMobileClick = useCallback(
    (id: number) => {
      const isOpening = mobileSelectedGame !== id;
      setMobileSelectedGame(isOpening ? id : null);
      if (isOpening) {
        reportOpened(id, "card");
        posthog.capture("mobile_game_expanded", { game_id: id });
      }
    },
    [mobileSelectedGame, reportOpened]
  );

  const handleScatterClick = useCallback(
    (id: number) => {
      setPinnedGame(id);
      const row = rowRefs.current.get(id);
      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (pinnedGame !== id) reportOpened(id, "chart");
      posthog.capture("scatter_plot_game_clicked", { game_id: id });
    },
    [pinnedGame, reportOpened]
  );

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
