"use client";

import { ComponentProps, useEffect, useRef } from "react";
import { Game } from "@/types/game";
import { LinkLocation, SEND_NOW, onFollow, reportShopLinkShown, track } from "@/lib/analytics";

interface GameLinkProps extends Omit<ComponentProps<"a">, "href" | "onClick" | "onAuxClick"> {
  game: Pick<Game, "id" | "name" | "link">;
  location: LinkLocation;
  /** The game's place in the list as shown, from 1. */
  position?: number;
  /** Tells the button on a phone's card from the link inside the opened card. */
  isCardButton?: boolean;
}

/** The link to a game's page on BoardGameGeek. */
export function BggLink({ game, location, position, isCardButton, ...anchor }: GameLinkProps) {
  return (
    <a
      {...anchor}
      href={game.link}
      target="_blank"
      rel="noopener noreferrer"
      {...onFollow((clickType) =>
        track(
          "external_link_clicked",
          {
            game_id: game.id,
            game_name: game.name,
            link_location: location,
            list_position: position,
            click_type: clickType,
            is_card_button: isCardButton,
          },
          SEND_NOW
        )
      )}
    />
  );
}

interface ShopLinkProps extends Omit<GameLinkProps, "isCardButton"> {
  href: string;
  /** A short fixed name, such as "wayland". */
  shop: string;
  /** The shop's country, not the visitor's, such as "GB". */
  countryStore: string;
  /** False for a link that earns nothing. */
  isPaid: boolean;
}

/** The only way to link to a shop, so that no such link goes uncounted. Not in use yet. */
export function ShopLink({
  game,
  location,
  position,
  href,
  shop,
  countryStore,
  isPaid,
  ...anchor
}: ShopLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);

  // Seen means at least half of it, for a second
  useEffect(() => {
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (entry.isIntersecting) {
          timer = window.setTimeout(() => reportShopLinkShown(game.id, shop, location), 1000);
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(ref.current!);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [game.id, shop, location]);

  return (
    <a
      {...anchor}
      ref={ref}
      href={href}
      target="_blank"
      rel={isPaid ? "sponsored noopener" : "noopener"}
      {...onFollow((clickType) =>
        track(
          "shop_link_clicked",
          {
            game_id: game.id,
            game_name: game.name,
            shop,
            country_store: countryStore,
            is_paid: isPaid,
            link_location: location,
            list_position: position,
            click_type: clickType,
          },
          SEND_NOW
        )
      )}
    />
  );
}
