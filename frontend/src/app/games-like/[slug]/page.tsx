import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { QUESTION_PAGES, findQuestionPage } from "@/lib/question-pages";
import { landingPageMetadata } from "@/lib/landing-metadata";
import { QuestionPageLayout } from "@/components/question-page";

export function generateStaticParams() {
  return QUESTION_PAGES.filter((p) => p.group === "games-like").map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  return landingPageMetadata("games-like", slug, parent);
}

export default async function GamesLikePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = findQuestionPage("games-like", slug);
  if (!page) notFound();

  return <QuestionPageLayout page={page} />;
}
