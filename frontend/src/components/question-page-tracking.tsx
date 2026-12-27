"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

/** Sends the same page view as the pages with the finder on them. Renders nothing. */
export function PageViewed({ page, totalGames }: { page: string; totalGames: number }) {
  useEffect(() => {
    posthog.capture("page_viewed", { page, total_games: totalGames });
  }, [page, totalGames]);
  return null;
}

interface GameLinkProps {
  id: number;
  name: string;
  href: string;
  className?: string;
}

/** A game's name, linked to its page on BoardGameGeek. */
export function GameLink({ id, name, href, className }: GameLinkProps) {
  const trackClick = () =>
    posthog.capture("external_link_clicked", {
      game_id: id,
      game_name: name,
      link_location: "list",
    });
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={trackClick}
      // A middle click also opens the link, but isn't a click event
      onAuxClick={(event) => event.button === 1 && trackClick()}
      className={className}
    >
      {name}
    </a>
  );
}
