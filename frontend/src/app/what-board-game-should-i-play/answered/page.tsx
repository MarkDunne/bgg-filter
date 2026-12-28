import type { Metadata, ResolvingMetadata } from "next";
import { answersFromAddress, answersToAddress } from "@/lib/evening-finder";
import FinderPage, { generateMetadata as finderMetadata } from "../page";

interface AnsweredPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The plain page's own, its canonical address included, so that search engines keep one page. */
export async function generateMetadata(
  props: unknown,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const metadata = await finderMetadata(props, parent);
  // The sharing picture belongs to the folder above, and doesn't come along by itself.
  const images = (await parent).openGraph?.images;
  return { ...metadata, openGraph: { ...metadata.openGraph, images } };
}

/**
 * The finder's page with the games for the answers in its address, for readers that run no scripts.
 * Visitors never see this path: next.config.ts serves it at the finder's own address.
 */
export default async function AnsweredFinderPage({ searchParams }: AnsweredPageProps) {
  // Repeated answers stay apart, so that the first one counts here as it does in the browser.
  const params = new URLSearchParams();
  for (const [name, values] of Object.entries(await searchParams)) {
    for (const value of [values ?? []].flat()) params.append(name, value);
  }
  return <FinderPage served={answersToAddress(answersFromAddress(params.toString()))} />;
}
