import type { NextConfig } from "next";
import { QUESTIONS } from "./src/lib/evening-finder";
import { ANSWERED_FINDER_PATH, FINDER_PATH } from "./src/lib/site";

/**
 * The finder's plain address is a static page. One with answers in it, such as "?players=2&time=60",
 * goes to a page that the server fills in, for readers that run no scripts. Moving here from another
 * of our pages (the "rsc" header) needs no server: the browser runs scripts and fills in the answers.
 */
const ANSWERED_FINDER = QUESTIONS.map(({ id, options }) => ({
  source: FINDER_PATH,
  has: [{ type: "query" as const, key: id, value: `(?:${options.map(({ value }) => value).join("|")})` }],
  missing: [{ type: "header" as const, key: "rsc" }],
  destination: ANSWERED_FINDER_PATH,
}));

/** Leaves fields out of the copy of a data file that the browser gets. The server's copy keeps them. */
const withoutInBrowser = (...leaveOut: string[]) => ({
  condition: "browser" as const,
  loaders: [{ loader: "./slim-data-loader.cjs", options: { leaveOut } }],
  as: "*.json",
});

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    rules: {
      // The descriptions, two thirds of the file, come from /descriptions when a game is opened
      "**/data/games.json": withoutInBrowser("description", "average", "types"),
      // Half of the file. They come from /finder-texts.json while the finder starts
      "**/data/finder-games.json": withoutInBrowser("line", "why"),
    },
  },
  async rewrites() {
    return {
      beforeFiles: ANSWERED_FINDER,
      afterFiles: [
        {
          source: "/ingest/static/:path*",
          destination: "https://eu-assets.i.posthog.com/static/:path*",
        },
        {
          source: "/ingest/:path*",
          destination: "https://eu.i.posthog.com/:path*",
        },
      ],
      fallback: [],
    };
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
