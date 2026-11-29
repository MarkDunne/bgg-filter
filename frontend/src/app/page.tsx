import { ExplorerPageLayout } from "@/components/landing-page";

export default function HomePage() {
  return (
    <ExplorerPageLayout
      h1="Find the best board game for your complexity"
      subtitle="The Goldilocks Score uses Pareto analysis on BoardGameGeek's top 1,000 games to find the highest-rated titles at every rules weight. A score of #1 means no game is both better-rated and easier to learn."
      syncUrl
      pageName="home"
      canonicalPath="/"
      includeFaqSchema
    />
  );
}
