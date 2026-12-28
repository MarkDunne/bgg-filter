"use client";

import type { ReactNode } from "react";

interface JumpLinkProps {
  /** The id of a part of this page. It needs `tabIndex={-1}`, so that the keyboard can go on from there. */
  to: string;
  className?: string;
  children: ReactNode;
}

/**
 * Goes to another part of the same page. The browser's own jump adds a step to the history that
 * Next.js doesn't know: coming back to it from another page would leave that other page on screen.
 */
export function JumpLink({ to, className, children }: JumpLinkProps) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        const target = document.getElementById(to);
        target?.scrollIntoView();
        target?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}
