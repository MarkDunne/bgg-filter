"use client";

import { onFollow, SEND_NOW, track } from "@/lib/analytics";

interface GamePageLinkProps {
  name: string;
  url: string;
  /** What the link leads to, for screen readers: "View its rulebook". */
  linkText: string;
  /** The game's place on the page, from 1. */
  position: number;
  className?: string;
  /** Leads to where a fact about the game stands, which isn't going on to the game. */
  isSource?: boolean;
  /** Instead of the name. */
  children?: string;
}

/** A link to a game, by its name, on a page with our own data. It leads to the publisher, like the links in the finder. */
export function GamePageLink({
  name,
  url,
  linkText,
  position,
  className,
  isSource = false,
  children = name,
}: GamePageLinkProps) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name}: ${linkText}, opens in a new tab`}
      translate={children === name ? "no" : undefined}
      className={className}
      {...onFollow((clickType) =>
        track(
          "external_link_clicked",
          {
            game_name: name,
            link_location: "own_list",
            link_host: new URL(url).hostname,
            is_game_page: !isSource,
            list_position: position,
            click_type: clickType,
          },
          SEND_NOW
        )
      )}
    >
      {children}
    </a>
  );
}
