"use client";

import { useEffect, useState } from "react";
import { Check, Send } from "lucide-react";
import { SEND_NOW, track } from "@/lib/analytics";
import type { Answers } from "@/lib/evening-finder";
import { ChangingText } from "@/components/changing-text";
import { sentAddress, sentMessage } from "@/lib/sent-games";

interface SendGamesProps {
  answers: Answers;
  /** The names of the three games, in the order in which they are shown. */
  games: string[];
}

/**
 * Hands a message with the three games to the phone's own sharing menu, or copies it. Give it a key
 * that changes with the games, so that "Copied" never stands under other ones.
 */
export function SendGames({ answers, games }: SendGamesProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = window.setTimeout(setIsCopied, 8000, false);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  const handleSend = async () => {
    const { origin } = window.location;
    const text = sentMessage(origin, answers, games);
    const report = (event: string, method: "menu" | "copied" | "prompt") =>
      track(event, { method, games, players: answers.players ?? null }, SEND_NOW);

    // Computers have such a menu too, but there the group's chat is mostly in another window.
    if ("share" in navigator && window.matchMedia("(pointer: coarse)").matches) {
      // Reported first, because the chat app may cover this page for good. Whoever changes their
      // mind comes back here, and is then taken off again.
      report("finder_games_sent", "menu");
      try {
        // The address is part of the text, because some apps keep only one of the two.
        await navigator.share({ text });
        return;
      } catch (error) {
        report("finder_send_cancelled", "menu");
        // Closed by the visitor, or a second tap while the menu is opening
        if (["AbortError", "InvalidStateError"].includes((error as Error).name)) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      report("finder_games_sent", "copied");
    } catch {
      report("finder_games_sent", "prompt");
      // One line only, so no message
      window.prompt("Copy this link and send it to your group:", sentAddress(origin, answers, games));
    }
  };

  const Icon = isCopied ? Check : Send;
  return (
    <div className="mt-4 rounded-2xl border bg-accent/60 p-4 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-5">
      <p className="leading-snug" aria-live="polite">
        <span key={`${isCopied}`}>
          <strong className="font-semibold">
            {isCopied ? "Copied. Now paste it into your group chat." : "Can’t decide alone?"}
          </strong>{" "}
          {!isCopied && "Send these three to your group. Each friend replies with a number."}
        </span>
      </p>
      <button
        type="button"
        onClick={handleSend}
        className="mt-3 flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground sm:mt-0 sm:w-auto"
      >
        <Icon className="size-4" aria-hidden="true" />
        <ChangingText>{isCopied ? "Copied" : "Send to my group"}</ChangingText>
      </button>
    </div>
  );
}
