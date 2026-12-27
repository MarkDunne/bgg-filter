import { ExplorerPageLayout } from "@/components/landing-page";
import { HOME_LIST } from "@/lib/list-guides";
import { TOP_GAMES } from "@/lib/question-pages";

export default function HomePage() {
  return (
    <ExplorerPageLayout
      h1="Find a Board Game That Suits Your Group"
      subtitle={`Choose how many of you there are, how long you have and how complex you like it. You’ll see the best-rated games that fit, from the ${TOP_GAMES} on BoardGameGeek.`}
      pageName="home"
      canonicalPath="/"
      tableBelow={HOME_LIST}
    />
  );
}
