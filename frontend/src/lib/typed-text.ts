/** Replaces a search that looks like an email address or a phone number. */
export const HIDDEN = "<hidden>";

const MAX_LENGTH = 60;
const SEVEN_DIGITS = /\p{Nd}(?:[^\p{L}\p{Nd}]*\p{Nd}){6,}/u;

/** What an event may hold of a visitor's search. Undefined without a search. */
export function searchForEvent(typed: string): string | undefined {
  const text = typed.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  if (!text) return undefined;
  if (text.includes("@") || SEVEN_DIGITS.test(text)) return HIDDEN;
  return text.slice(0, MAX_LENGTH);
}

/** Takes the visitor's search out of every address in a text. */
export function hideSearchInAddresses(text: string): string {
  return text.replace(/([?&]search=)[^&#"\\\s]*/g, "$1hidden");
}
