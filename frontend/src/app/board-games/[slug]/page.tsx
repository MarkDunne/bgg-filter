import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FINDER_GAMES from "@/data/finder-games.json";
import { FinderLink } from "@/components/finder-link";
import { OwnListTables, shortReason } from "@/components/own-list";
import { PlainFooter } from "@/components/plain-footer";
import { PlainHeader } from "@/components/plain-header";
import { PageViewed } from "@/components/question-page-tracking";
import { answersToAddress, playersText, timeText, type FinderGame } from "@/lib/evening-finder";
import { buildOwnList, findOwnListPage, OWN_LIST_PAGES, ownListPath } from "@/lib/own-lists";
import { FINDER_PATH, SITE_NAME, SITE_URL } from "@/lib/site";
import { slugify } from "@/lib/slugify";

const GAMES = FINDER_GAMES as FinderGame[];
const LINK_STYLE = "font-medium text-primary underline underline-offset-2 hover:no-underline";
const FINDER_LABEL = "What should we play?";

type Props = { params: Promise<{ slug: string }> };

/** Any other address answers with "not found". */
export const dynamicParams = false;

export function generateStaticParams() {
  return OWN_LIST_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const page = findOwnListPage((await params).slug);
  if (!page) return {};
  const { title, description } = page;
  const url = `${SITE_URL}${ownListPath(page)}`;
  const inherited = (await parent).openGraph;
  return {
    title: { absolute: title },
    description,
    keywords: null,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: inherited?.siteName,
      locale: inherited?.locale,
      title,
      description,
      url,
    },
  };
}

/** ["A", "B", "C"] becomes "A, B and C". */
function Names({ names }: { names: string[] }) {
  return names.map((name, index) => (
    <span key={name}>
      {index > 0 && (index === names.length - 1 ? " and " : ", ")}
      <strong className="font-semibold">{name}</strong>
    </span>
  ));
}

export default async function OwnListPage({ params }: Props) {
  const page = findOwnListPage((await params).slug);
  if (!page) notFound();

  const url = `${SITE_URL}${ownListPath(page)}`;
  const list = buildOwnList(page, GAMES);
  const games = list.groups.flatMap(({ matches }) => matches.map(({ game }) => game));
  const startNames = list.start.map(({ game }) => game.name);
  const keepLooking = [
    ...page.related.map((slug) => {
      const other = findOwnListPage(slug)!;
      return { path: ownListPath(other), text: other.h1 };
    }),
    ...(page.wider ?? []),
  ];
  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: FINDER_LABEL, item: `${SITE_URL}${FINDER_PATH}` },
        { "@type": "ListItem", position: 3, name: page.label, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: page.h1,
      url,
      numberOfItems: games.length,
      itemListElement: games.map(({ name }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        url: `${url}#${slugify(name)}`,
      })),
    },
  ];

  return (
    <div className="container mx-auto min-h-screen max-w-[1080px] px-3.5 py-5 sm:px-6 sm:py-8">
      {schemas.map((schema) => (
        <script
          key={schema["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <PageViewed page={`own-list_${page.slug}`} totalGames={games.length} />

      <PlainHeader crumbs={[{ text: FINDER_LABEL, path: FINDER_PATH }, { text: page.label }]} h1={page.h1}>
        <div className="mt-3 max-w-3xl space-y-3 leading-relaxed text-foreground/90">
          <p className="text-lg leading-relaxed">
            {page.lead} <Names names={startNames} />
            {/[.!?]$/.test(startNames[2]) ? "" : "."}
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            {list.start.map((match) => (
              <li key={match.game.name}>
                <strong translate="no" className="font-semibold">
                  {match.game.name}
                </strong>{" "}
                <span className="text-muted-foreground">
                  ({playersText(match.game)} · {timeText(match.game)} · {match.game.tags.join(", ")})
                </span>
                : {shortReason(match)}
              </li>
            ))}
          </ul>
          <p>{page.intro({ suitable: list.suitable, all: GAMES.length })}</p>
          <p className="text-sm text-muted-foreground">
            An AI collected these facts from publishers and rulebooks, chose the games and wrote the
            texts. It hasn&apos;t played them.{" "}
            <Link
              href={`${FINDER_PATH}#facts`}
              prefetch={false}
              className="underline underline-offset-2 hover:text-primary"
            >
              Where the facts come from
            </Link>
          </p>
        </div>
      </PlainHeader>

      <main className="space-y-10">
        <OwnListTables page={page} list={list} />

        <p className="rounded-xl border bg-accent p-4 leading-relaxed sm:p-5">
          Not sure yet?{" "}
          <FinderLink
            location={`own-list_${page.slug}`}
            answers={answersToAddress(page.answers)}
            className={LINK_STYLE}
          >
            {page.finderLinkText}
          </FinderLink>
          .
        </p>

        <section className="max-w-3xl space-y-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">How to choose</h2>
          {page.advice.map(({ heading, text }) => (
            <div key={heading} className="space-y-1">
              <h3 className="font-semibold">{heading}</h3>
              <p className="leading-relaxed text-foreground/80">{text}</p>
            </div>
          ))}
        </section>

        <nav aria-labelledby="keep-looking" className="space-y-1">
          <h2 id="keep-looking" className="font-display text-2xl font-bold tracking-tight">
            Keep looking
          </h2>
          <ul>
            {keepLooking.map((link) => (
              <li key={link.path}>
                <Link
                  href={link.path}
                  prefetch={false}
                  className={`${LINK_STYLE} inline-flex min-h-11 items-center`}
                >
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <PlainFooter />
    </div>
  );
}
