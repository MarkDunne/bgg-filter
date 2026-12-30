import { MetadataRoute } from "next";
import { ABOUT_PATH, FINDER_PATH, SITE_URL } from "@/lib/site";
import { DATASET_META } from "@/lib/games";
import { ALL_LANDING_PAGES } from "@/lib/seo-pages";
import { OWN_LIST_PAGES, ownListPath } from "@/lib/own-lists";
import { FIRST_PLAYERS_PATH } from "@/lib/first-players";
import { lastChange } from "@/lib/page-dates";
import { RULEBOOKS_PATH } from "@/lib/rulebooks";
import { VOTE_LIST_PAGES, voteListPath } from "@/lib/vote-lists";

export default function sitemap(): MetadataRoute.Sitemap {
  /** On each page that shows BoardGameGeek's data. */
  const lastModified = DATASET_META.updatedAt;

  const pages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    { url: `${SITE_URL}${FINDER_PATH}`, changeFrequency: "monthly", priority: 0.9 },
    ...OWN_LIST_PAGES.map((page) => ({
      url: `${SITE_URL}${ownListPath(page)}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...ALL_LANDING_PAGES.map((page) => ({
      url: `${SITE_URL}${page.path}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: page.group === "players" || page.group === "complexity" ? 0.85 : 0.75,
    })),
    ...VOTE_LIST_PAGES.map((page) => ({
      url: `${SITE_URL}${voteListPath(page)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
    { url: `${SITE_URL}${RULEBOOKS_PATH}`, changeFrequency: "yearly", priority: 0.75 },
    { url: `${SITE_URL}${FIRST_PLAYERS_PATH}`, changeFrequency: "yearly", priority: 0.75 },
    { url: `${SITE_URL}${ABOUT_PATH}`, changeFrequency: "yearly", priority: 0.5 },
  ];

  return pages.map((page) => ({
    ...page,
    lastModified: lastChange(new URL(page.url).pathname, page.lastModified),
  }));
}
