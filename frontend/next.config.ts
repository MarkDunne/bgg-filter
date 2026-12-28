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

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    rules: {
      "**/data/games.json": {
        condition: "browser",
        loaders: ["./slim-games-loader.cjs"],
        as: "*.json",
      },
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
