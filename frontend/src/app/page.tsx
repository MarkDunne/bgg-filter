import { ExplorerPageLayout } from "@/components/landing-page";
import { HOME_LIST } from "@/lib/list-guides";

export default function HomePage() {
  return (
    <ExplorerPageLayout
      h1="Find a Board Game That Suits Your Group"
      subtitle="Choose how many of you there are, how long you have and how complex you like it. You’ll see the best-rated games that fit, from the top 1,000 on BoardGameGeek."
      pageName="home"
      canonicalPath="/"
      tableBelow={HOME_LIST}
    />
  );
}
