/**
 * The finder at an address that holds answers, such as "?players=2&time=60": it starts on the three
 * games, with the questions folded away behind "Change". See "The evening finder" in the README.
 */
import { FINDER_PATH } from "./site.ts";

/**
 * Whether this visit starts on the games. Not where the visitor had the questions open before they
 * reloaded or came back, and not from another of our pages, whose links promise the questions.
 *
 * It is also sent to the browser as text: it can't use anything outside itself.
 */
export function startsOnGames(finderPath: string): boolean {
  if (window.history.state?.questionsOpen) return false;
  const from = document.referrer.split("?")[0];
  const { origin } = window.location;
  return !from.startsWith(`${origin}/`) || from === origin + finderPath;
}

/**
 * Runs inside the finder, before its questions are drawn, so that nothing jumps. The served page
 * itself keeps them, for readers that run no scripts.
 */
export const FOLD_SCRIPT = `if((${startsOnGames.toString()})(${JSON.stringify(FINDER_PATH)}))document.currentScript.parentElement.dataset.folded=""`;

/** Goes with this step of the browser's history, so a reload and the Back button find it again. */
export function rememberOpen(questionsOpen: boolean, address?: string) {
  window.history.replaceState({ questionsOpen }, "", address);
}
