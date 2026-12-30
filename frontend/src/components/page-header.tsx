import Link from "next/link";
import { DATASET_META, formatUpdatedDate } from "@/lib/games";
import { SITE_NAME } from "@/lib/site";
import { ChevronRight } from "lucide-react";

interface PageHeaderProps {
  h1: string;
  breadcrumbLabel?: string;
  /** Shown under the heading. */
  children: React.ReactNode;
}

export function PageHeader({ h1, breadcrumbLabel, children }: PageHeaderProps) {
  return (
    <header className="mb-3.5 sm:mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:gap-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link
            href="/"
            prefetch={false} // It would load every game on pages that don't have the finder
            className="font-display font-semibold text-sm text-foreground hover:text-primary transition-colors"
          >
            {SITE_NAME}
          </Link>
          {breadcrumbLabel && (
            // A phone has no room for it beside the logo, and the heading says the same
            <span className="hidden sm:flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-foreground/80 font-medium">{breadcrumbLabel}</span>
            </span>
          )}
        </div>

        <div className="contents sm:flex items-center gap-x-4">
          <div className="order-last w-full sm:order-none sm:w-auto text-xs text-muted-foreground tabular-nums">
            Top {DATASET_META.gameCount.toLocaleString()} BGG games · Updated{" "}
            <time dateTime={DATASET_META.sourceDate}>
              {formatUpdatedDate(DATASET_META.sourceDate)}
            </time>
          </div>
          <a
            href="https://boardgamegeek.com"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 max-w-full"
          >
            {/* BoardGameGeek's own logo file, unaltered. Its terms require the text to stay legible. */}
            <img src="/powered-by-bgg.svg" alt="Powered by BGG" width={162} height={36} className="h-9 w-auto object-contain" />
          </a>
        </div>
      </div>

      <div className="max-w-3xl space-y-1.5">
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
          {h1}
        </h1>
        {children}
      </div>
    </header>
  );
}
