import type { Metadata } from "next";
import Link from "next/link";
import { PlainFooter } from "@/components/plain-footer";
import { PlainHeader } from "@/components/plain-header";
import { GAME_COUNT } from "@/lib/game-count";
import { PLAYER_PAGES } from "@/lib/seo-pages";
import { FINDER_PATH } from "@/lib/site";

/**
 * Takes out what the layout says about the home page. Next.js adds "noindex" by itself, and the
 * layout's "index, follow" would contradict it.
 */
export const metadata: Metadata = {
  title: { absolute: "Page not found" },
  description: null,
  keywords: null,
  robots: null,
  alternates: null,
  openGraph: null,
  twitter: null,
};

/**
 * For every address that the site doesn't have. **Next.js sends this along with every other page**,
 * so keep it short, and use no client component that those pages don't load anyway.
 */
export default function NotFound() {
  return (
    <div className="container mx-auto min-h-screen max-w-3xl px-3.5 py-5 sm:px-6 sm:py-8">
      <PlainHeader crumbs={[]} h1="This page doesn’t exist">
        <p className="mt-2 text-lg leading-relaxed text-foreground/90">
          The link may be old or mistyped. You can still find a game from here.
        </p>
      </PlainHeader>
      <main>
        <Link
          href={FINDER_PATH}
          prefetch={false}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2 font-medium text-primary-foreground hover:bg-primary/90"
        >
          Answer a few questions, get three games
        </Link>
        <h2 className="mt-8 font-display text-xl font-bold">Or see the best games for</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PLAYER_PAGES.map(({ path, label }) => (
            <li key={path}>
              <Link
                href={path}
                prefetch={false}
                className="flex min-h-11 items-center rounded-lg border bg-card px-4 py-2 font-medium hover:text-primary"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/"
          prefetch={false}
          className="mt-5 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 hover:no-underline"
        >
          Or filter all {GAME_COUNT} games yourself
        </Link>
      </main>
      <PlainFooter />
    </div>
  );
}
