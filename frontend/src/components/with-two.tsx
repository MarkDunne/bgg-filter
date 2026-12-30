import FINDER_GAMES from "@/data/finder-games.json";
import type { FinderGame } from "@/lib/evening-finder";
import { WITH_TWO_HEADING, whatChangesWithTwo } from "@/lib/with-two";
import { cn } from "@/lib/utils";
import { GamePageLink } from "./game-page-link";
import { NAME_LINE } from "./name-line";

/** Games made for more people, by what their rules change for two. */
export function WithTwo() {
  const groups = whatChangesWithTwo(FINDER_GAMES as FinderGame[]);
  const names = groups.flatMap(({ games }) => games.map(({ name }) => name));
  return (
    <section className="space-y-6">
      <div className="max-w-3xl space-y-1.5">
        <h2 className="font-display text-2xl font-bold text-foreground">{WITH_TWO_HEADING}</h2>
        <p className="leading-relaxed text-foreground/80">
          Do you have a game that is mostly played with more people, or are you thinking of buying one? In
          these, the rules for two are different. We took that from the publishers’ own rules and pages, not
          from BoardGameGeek. This isn’t a ranking.
        </p>
      </div>
      <div className="grid gap-x-10 gap-y-7 md:grid-cols-2">
        {groups.map(({ heading, games }) => (
          <section key={heading} className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-foreground">{heading}</h3>
            <ul className="space-y-3.5">
              {games.map(({ name, text, page, source }) => (
                <li key={name}>
                  <GamePageLink
                    name={name}
                    url={page.url}
                    linkText={page.text}
                    position={names.indexOf(name) + 1}
                    className={cn("font-medium text-foreground hover:text-primary", NAME_LINE)}
                  />
                  {page.language && (
                    <span className="ml-1.5 whitespace-nowrap text-xs text-muted-foreground">
                      page in {page.language}
                    </span>
                  )}
                  <p className="leading-relaxed text-foreground/80">
                    {text}{" "}
                    <GamePageLink
                      name={name}
                      url={source.url}
                      linkText={source.text}
                      position={names.indexOf(name) + 1}
                      isSource
                      className="whitespace-nowrap text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      {source.text}
                    </GamePageLink>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
