// Tells Bing, through IndexNow (https://www.indexnow.org), which pages of the live site have
// changed since the last run. Run by .github/workflows/tell-bing.yml after each deployment.
//
//   node tell-bing.mjs <record file>
//
// The record holds a fingerprint of each page's text. It is only updated once Bing has accepted
// the list, so pages that couldn't be sent are sent by the next run. Without a record, nothing is
// sent: the run only makes one. DRY_RUN=1 sends nothing and leaves the record as it was.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const SITE = process.env.SITE ?? "https://www.findmeaboardgame.com";
const ENDPOINT = process.env.INDEXNOW_ENDPOINT ?? "https://www.bing.com/indexnow";
// Not a secret: it shows that the sender can put a file on the site, frontend/public/<key>.txt
const KEY = "ee957b6556b5c10ddb319476d2e15e40";
const HEADERS = { "User-Agent": "findmeaboardgame-tell-bing" };

const attributeOf = (html, tag) => html.match(tag)?.[1] ?? "";

/**
 * What a page says: its title, description and text. Numbers and dates are left out, because every
 * weekly update moves a rating by a hundredth somewhere. A game that comes, goes or changes place
 * does count. The footer is left out, because it links to every page.
 */
export function textOf(html) {
  const head =
    attributeOf(html, /<title>([^<]*)/) +
    " " +
    attributeOf(html, /<meta name="description" content="([^"]*)/);
  const body = html
    .slice(html.indexOf("<body"))
    .replace(/<(script|style|svg|footer|time)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ");
  return `${head} ${body}`.replace(/\d+(?:[.,]\d+)*/g, "").replace(/\s+/g, " ").trim();
}

/** Addresses that are new, say something else, or are gone. */
export function changedUrls(before, now) {
  return [...new Set([...Object.keys(before), ...Object.keys(now)])]
    .filter((url) => before[url] !== now[url])
    .sort();
}

async function get(url) {
  const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

async function readLivePages(sitemap) {
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  if (urls.length === 0) throw new Error("The sitemap lists no pages.");
  const pages = {};
  for (const url of urls) {
    const text = textOf(await get(url));
    // An empty or broken page must not count as a change
    if (text.length < 500) throw new Error(`${url} has hardly any text.`);
    pages[url] = createHash("sha256").update(text).digest("hex").slice(0, 16);
  }
  return pages;
}

async function tellBing(urlList) {
  const keyLocation = `${SITE}/${KEY}.txt`;
  if ((await get(keyLocation)).trim() !== KEY) throw new Error(`${keyLocation} lacks the key.`);
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { ...HEADERS, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation, urlList }),
    signal: AbortSignal.timeout(30_000),
  });
  // 202 means that the key is still being checked
  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`Bing answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  console.log(`Bing answered ${response.status}.`);
}

async function main(recordFile) {
  const dryRun = process.env.DRY_RUN === "1";
  const before = await readFile(recordFile, "utf8").then(JSON.parse, (error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  const sitemap = await get(`${SITE}/sitemap.xml`);
  const now = await readLivePages(sitemap);

  if (before === null) {
    console.log(`No record yet. Recorded ${Object.keys(now).length} pages and sent nothing.`);
  } else {
    // The record comes from an earlier run, so send nothing from it that isn't our own address
    const changed = changedUrls(before, now).filter((url) => new URL(url).origin === SITE);
    console.log(`${changed.length} of ${Object.keys(now).length} pages changed.`);
    for (const url of changed) {
      console.log(`  ${url}`);
      const date = sitemap.match(`<loc>${url}</loc>\\s*<lastmod>([^<]+)`)?.[1];
      if (url in now && !(Date.parse(date) > Date.now() - 24 * 60 * 60 * 1000)) {
        console.log(`::warning::${url} changed. Renew its date in frontend/src/lib/page-dates.ts.`);
      }
    }
    if (changed.length > 0 && !dryRun) await tellBing(changed);
  }
  if (!dryRun) await writeFile(recordFile, JSON.stringify(now, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!process.argv[2]) throw new Error("Usage: node tell-bing.mjs <record file>");
  await main(process.argv[2]);
}
