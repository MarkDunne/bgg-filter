import { Fragment } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

interface PlainHeaderProps {
  /** The pages between the home page and this one, then this one, which needs no path. */
  crumbs: { text: string; path?: string }[];
  h1: string;
  className?: string;
  /** Shown under the heading. */
  children: React.ReactNode;
}

/** For pages without BoardGameGeek's data. The others have PageHeader, with the logo that its terms ask for. */
export function PlainHeader({ crumbs, h1, className, children }: PlainHeaderProps) {
  return (
    <header className={cn("mb-6", className)}>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground"
      >
        <Link
          href="/"
          prefetch={false} // It would load every game
          className="font-display text-sm font-semibold text-foreground transition-colors hover:text-primary"
        >
          {SITE_NAME}
        </Link>
        {crumbs.map(({ text, path }) => (
          <Fragment key={text}>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            {path ? (
              <Link href={path} prefetch={false} className="font-medium text-foreground/80 hover:text-primary">
                {text}
              </Link>
            ) : (
              <span className="font-medium text-foreground/80">{text}</span>
            )}
          </Fragment>
        ))}
      </nav>
      <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {h1}
      </h1>
      {children}
    </header>
  );
}
