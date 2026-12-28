import { BlockList, isIPv6 } from "node:net";
import { after, NextResponse, type NextRequest } from "next/server";
import { answersFromAddress, answersToAddress } from "@/lib/evening-finder";
import { FINDER_PATH } from "@/lib/site";

/**
 * Tells PostHog which pages OpenAI's robots open, because they run no scripts. The matcher below keeps
 * everyone else out of this file. See "What ChatGPT opens" in the README.
 */

/**
 * Runs only for the robots in ROBOTS, and only for a page: no file, no picture, no part of a page.
 * The three games that somebody sent to their friends are left out too.
 */
export const config = {
  matcher: [
    {
      source: "/((?!_next/|ingest/|descriptions/|.*\\.|.*opengraph-image|.*/these-three).*)",
      has: [{ type: "header", key: "user-agent", value: ".*(?:ChatGPT-User|OAI-SearchBot).*" }],
      missing: [{ type: "header", key: "rsc" }],
    },
  ],
};

/** Each robot, and where OpenAI publishes the addresses that it comes from. */
const ROBOTS = {
  "ChatGPT-User": "https://openai.com/chatgpt-user.json",
  "OAI-SearchBot": "https://openai.com/searchbot.json",
};

type Robot = keyof typeof ROBOTS;

/** OpenAI's lists by robot and day, for as long as the server keeps this file awake. */
const lists: Record<string, BlockList> = {};

/** Whether OpenAI lists the visitor's address. Anyone can use a robot's name. */
async function isConfirmed(robot: Robot, address: string) {
  const key = `${robot} ${new Date().toDateString()}`;
  if (!lists[key]) {
    const response = await fetch(ROBOTS[robot], { signal: AbortSignal.timeout(2000) });
    const { prefixes }: { prefixes: Record<string, string>[] } = await response.json();
    const list = new BlockList();
    for (const [network, bits] of prefixes.flatMap(Object.values).map((prefix) => prefix.split("/"))) {
      list.addSubnet(network, Number(bits), isIPv6(network) ? "ipv6" : "ipv4");
    }
    lists[key] = list;
  }
  return lists[key].check(address, isIPv6(address) ? "ipv6" : "ipv4");
}

export function proxy(request: NextRequest) {
  const { pathname, search, origin } = request.nextUrl;
  const agent = request.headers.get("user-agent") ?? "";
  const robot = (Object.keys(ROBOTS) as Robot[]).find((name) => agent.includes(name));
  const timestamp = new Date().toISOString();

  // Runs once the robot has been let through, so it never waits for any of this.
  after(async () => {
    if (!robot || request.method !== "GET") return;
    // What can't be found out within two seconds is left out of the record.
    const [confirmed, status] = await Promise.all([
      isConfirmed(robot, request.headers.get("x-real-ip") ?? "").catch(() => undefined),
      // The robot's own answer can't be seen from here, so ask for the same page once more.
      fetch(origin + pathname, {
        method: "HEAD",
        redirect: "manual",
        signal: AbortSignal.timeout(2000),
      }).then((response) => response.status, () => undefined),
    ]);
    await fetch("https://eu.i.posthog.com/i/v0/e/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(2000),
      body: JSON.stringify({
        api_key: process.env.NEXT_PUBLIC_POSTHOG_KEY,
        event: "robot_page_opened",
        distinct_id: robot,
        timestamp,
        properties: {
          robot,
          robot_confirmed: confirmed,
          page_path: pathname.slice(0, 200),
          page_status: status,
          finder_answers:
            pathname === FINDER_PATH ? answersToAddress(answersFromAddress(search)) : undefined,
          $process_person_profile: false,
          $geoip_disable: true,
        },
      }),
    });
  });

  return NextResponse.next();
}
