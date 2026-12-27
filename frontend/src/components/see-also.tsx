import Link from "next/link";
import { QUESTION_PAGES } from "@/lib/question-pages";

/** Links to the question pages that name this page as related. */
export function SeeAlso({ path }: { path: string }) {
  const pages = QUESTION_PAGES.filter((page) => page.related.some((link) => link.path === path));
  if (pages.length === 0) return null;
  return (
    <p className="text-sm text-muted-foreground">
      See also:{" "}
      {pages.map((page, index) => (
        <span key={page.path}>
          {index > 0 && " · "}
          <Link
            href={page.path}
            prefetch={false}
            className="font-medium text-primary underline underline-offset-2 hover:no-underline"
          >
            {page.h1}
          </Link>
        </span>
      ))}
    </p>
  );
}
