import meta from "@/data/meta.json";

/** How many games the lists cover, such as "1,000". Unlike games.ts, this doesn't load the games with it. */
export const GAME_COUNT = meta.gameCount.toLocaleString("en-US");
