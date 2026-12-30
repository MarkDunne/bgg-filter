import type { HTMLAttributes } from "react";

interface ChangingTextProps extends HTMLAttributes<HTMLElement> {
  as?: "span" | "p" | "h3";
  children: string;
}

/**
 * A text that can change while the page is open. A browser's translator reads each text once, and
 * puts its translation in later, often when it comes near the screen. If React has changed the text
 * in its place by then, the translation of the old one goes in. So a new text gets a new element.
 */
export function ChangingText({ as: Tag = "span", children, ...props }: ChangingTextProps) {
  return (
    <Tag key={children} {...props}>
      {children}
    </Tag>
  );
}

/** The same in a button. A click goes through it, so that PostHog records the button and its whole text. */
export function ButtonText({ children }: { children: string }) {
  return <ChangingText className="pointer-events-none">{children}</ChangingText>;
}
