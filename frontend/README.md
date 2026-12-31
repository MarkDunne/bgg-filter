This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## The evening finder

`/what-board-game-should-i-play` asks who is at the table, how long they have, what kind of evening they want and how deep a game, and answers with three games. The `EveningFinder` component can stand on any page. The matching is in `src/lib/evening-finder.ts`, with tests beside it.

It runs only on `src/data/finder-games.json`: facts that we collected from publishers, distributors and rulebooks. **Keep BoardGameGeek's data, pictures and links out of it**, and don't import `src/lib/games.ts` on its page. Ratings only helped to choose which games are in the file, and play no part in the order. To add a game, copy an entry and fill in every field from the sources that you list in it:

- `null` means not known, and the page says so, except for `ruleWords`, where the card leaves the line out. Never guess. A time that is plainly wrong counts as not known too: say in `note` what the source says.
- `minutesEach` replaces `minMinutes` and `maxMinutes` when the publisher gives a time for each player.
- `ruleWords` counts what a new group has to read in the English rulebook before its first standard game, without solo games, variants, later missions, card lists, summaries and stories. Don't use a count made in another way, or a rulebook from a site that asks robots to stay out.
- `line` is our own sentence. It says nothing that the source doesn't, and shares neither its phrases nor its order of ideas. `evenings` and `depths` (both best match first) and `tags` are our own labels.
- `tags` are shown as "Features". Each needs words in one of the game's sources, in our own sentences or in the title on the box, never only our memory. It has to keep a promise: somebody who picks the game for that word gets it. So `maps` is a map on which your place matters, `fantasy` is magic, myths or fairy tales, `history` a real past that is named, `economy` earning or investing and not only paying, `cards` what you mostly do on your turn, and `luck` pushing your luck or very little else. A game may have as many as are true. Put a new one last.
- Tags also steer. `children`, `teams`, `hidden roles`, `campaign` and `deduction` decide who gets a game or which of our own lists it's on. And each tag that two games share makes it less likely that the finder shows them together (`likeness`), so leave out one that only repeats another: a game with `hidden roles` needs no `deduction` for finding out who is who. A tag that is also in `shownOnly` is shown and doesn't count there. Compare the picks for every combination of answers before and after a change, also when you take a tag out of `shownOnly`.
- `why` is shown after "Why this one:". Say which people the game suits and which of its rules makes it so. It has to add something to the box and to `line`, and claims no experience, because nobody here has played the games.
- `tableNotes` say what a number of players does to the game, such as a bluffing game that is thin with three. `fit` is added to the game's score: from 1 (at its best) to -3 (play something else). Below 0, the note is shown as a warning, and for two or more people it counts double (`WARNED`), so that a game without one mostly goes first. A fit of 0 only says what changes: the game still loses points for a table far below its highest number. Give the reason that lies in the rules, never a poll or a rating. If the rule is only in one edition, name that edition: people may own another.
- `exceptPlayers` lists numbers inside the range that don't work, such as `[3]` for a game for two or four.
- `playedOnce` is a sentence shown on the card of a game that is used up once it's played or solved. Such a game ranks lower and is left out of the page's advice on what to buy.
- `note` is shown to visitors: the edition, or where two sources disagree.
- `notForChildren` is our own judgement, for a game whose subject isn't for children. The finder then keeps the game from families, even where the box gives a low age or `age` is `null`.
- `sources` are pages that we may link to, over https. A page in another language says so beside its link, and an English one goes first (`PAGE_LANGUAGES`, `gamePage`). Take a foreign page only for the facts that no English page gives, and write a `note` only where its edition differs from the English one.
- `awards` come from the prize's own site, for the box that the entry is about. An empty list says "none that we know of" on the card, so look before you leave it empty.

The three games never come from the same family. `FAMILIES` in `evening-finder.ts` lists by hand which games are too alike, because a shared name says little: Dune and Dune: Imperium have nothing in common but the desert. When a new game's name begins like another's, a test asks which it is. Add the pair to `FAMILIES`, or to `ONLY_A_NAME_IN_COMMON` in the test.

A box that says "60–240 minutes" means a small table and a full one. So `duration` counts on the part of that range where the number of players stands among those that the game takes: four hours for a full table. It never counts on less than the middle, because someone who gets a suggestion has often never played it. `minutesEach` needs no such guess, so prefer it wherever a publisher or a rulebook gives a time for each player.

A game with two `depths` stands between them and suits whoever asks for either. Its card says "fairly easy" or "fairly deep". Only to someone who asked for "Some thinking" does it say "some thinking", because readers took the other words for a sign that the finder hadn't listened, and then the opened card adds "on the easy side" or "on the deep side" (`depthText`, `depthSide`). Don't name both depths on every card: that puts off whoever asked for a game that is easy to learn.

When fewer than three games fit, the picks that miss something come nearest first. A step in depth counts for more than a kind of evening that is near (`DEPTH_STEP`, `NEAR_EVENING`). Not playing on the same side, when that was asked, counts for more still (`NOT_TOGETHER`). An age on the box above the youngest player's counts as a share of that player's age (`TOO_YOUNG`): 14+ is far off for a child of six, and nearly right for one of twelve. A game that needs twice the time that people have is never close (`TWICE_THE_TIME`). A game that is thin with this many people is further off with each person that it wasn't made for (`ONE_TOO_MANY`), so a game for two is no answer for nine. If neither of the first two picks suits the youngest, the third one does. If both miss the time or the kind of evening, the third one keeps it, as long as a game that does is near. When even the nearest is further off than `CLOSE_ENOUGH`, the page says that nothing comes close, or, with a child at the table, for how many of the three the youngest is old enough.

When no game fits, the page also offers to change one answer: the time, the depth or the kind of evening, never who plays (`findSwaps`). Each offer names the three games that the press brings, and all three fit, or it isn't made. The smallest change comes first, measured like a game that misses it. Giving up the kind of evening comes late (`ANY_EVENING`), because readers minded that most. There are at most two offers, so that a phone still shows a game below them. `finder_answer_swapped` and `finder_swap_undone` record the presses.

"We have this one" and "Not this one" keep a list in the visitor's own browser, in localStorage under `finder-put-aside`. `findGames` takes the games out one by one in the order in which they were put aside, so that each press changes one pick and leaves the other two.

An address can hold the answers, such as `?players=2&time=120&depth=deep`, and the page's text says which ones. Many readers, ChatGPT among them as far as we know, run no scripts, so the games have to be in the page that the server sends. The plain address is a static page. A rewrite in `next.config.ts` sends a full page load with an answer in its address to `answered/page.tsx`, the same page filled in by the server. That runs one Vercel function for each load. Moving to such an address from another of our pages runs none, because the browser fills in the answers. All of these addresses have the plain one as their canonical address.

Whoever opens such an address starts on the three games. The questions are folded away behind "Change", next to the answers in words (`src/lib/start-on-games.ts`). A small script folds them before the page is drawn, so nothing jumps, and the served text stays the same for readers without scripts. They stay open for someone who answered them on the page and reloads or comes back, and after a click on another of our pages, because those links promise the questions. One of them is "answer more questions" in the A/B test, so the test's visitors see no difference. Where the games come first, `finder_results_shown` needs no scrolling any more, so it is sent for more of these visits than before.

On a slow connection people answer before the scripts have arrived. The browser marks those answers by itself, and the finder takes them over once it runs (`takeEarlyAnswers`). A small script in the served page does the same for "Surprise me again" (`EARLY_TAP_SCRIPT`).

The questions wait for the facts that choose the games, but not for `line` and `why`, which are half of `finder-games.json`. `next.config.ts` leaves those two out of the browser's copy. They come from `/finder-texts.json`, which the finder's script asks for as soon as it runs, and again until it gets them. Until then a card shows pale lines in their place. So in a client component read them with `useGameText`, inside a `<Suspense>`: `game.line` is empty there, whatever its type says. The served page has both texts in place.

`node --test "src/**/*.test.ts"` tries every combination of answers.

### Sending the three games to a group

Under the three games, "Send to my group" hands a numbered message with their names to the phone's own sharing menu, or copies it on a computer. The group answers with a number in its own chat, so nothing is stored. The code is in `send-games.tsx` and `src/lib/sent-games.ts`.

- The address in the message leads to `/what-board-game-should-i-play/these-three`. It names the games (`games=azul.cascadia.splendor`) beside the answers, so the friends see the three that were sent, also after "Not this one" or after new games came in. **Changing a game's name breaks the messages that hold it.** The other games then keep their numbers.
- The server fills in that page and its preview picture (`picture/route.tsx`), so both work without scripts. Each opening of either runs one Vercel function. The page asks search engines to leave it out.
- The button is on the finder's own page only, not in the finder above a list, where the A/B test runs.
- The page's links to games use `GamePageLink`, which sends `link_location` "own_list", so that the test's counting query leaves them out. Keep it that way.
- `finder_games_sent` minus `finder_send_cancelled` says who sent the games. Who came through a message has a `$pageview` of that page, and `utm_source` "friend".

## Lists on our own data

The pages under `/board-games/` each answer one question with a list, such as "Board Games for 8 Players". They run on the same facts as the finder and on its rules: `src/lib/own-lists.ts` says for each page which answers it stands for, how its games are grouped, and its texts. **Nothing on them comes from BoardGameGeek**, so they use `PlainHeader` and `PlainFooter`, not `PageHeader` or `SeoFooter`, and a test checks their imports.

- To add a page, add an entry to `OWN_LIST_PAGES`. Its address, sharing picture, place in the sitemap, link on the finder's page and link at the foot of the list pages follow. `topic` says under which heading it stands there. Give it to at least one other page as `related`.
- Add one only for a question that people demonstrably ask, and only if our games answer it well. The tests ask for at least 8 games (`FEWEST_GAMES`), and at most 60% of them shared with any other page.
- A page shows at most `MOST_GAMES`. `most` on a group says how many of its games to show, the best first, and the intro gives the count, so nobody takes the list for all that there is.
- The texts name no game and give no number that isn't worked out, because the facts change. Where a text says something about the whole list, `own-lists.test.ts` holds the list to it.
- `line`, `why` and `tableNotes` come from the game's own entry, so correct them there.

## What changes with two, three, four or five

Below their lists, the pages from `/players/2-players` to `/players/5-players` say for some games what their rules change at that number (`src/lib/number-rules.ts`, `number-rules.tsx`). Many sentences are the finder's own `tableNotes`, so correct them there. A game whose rule has no note in the finder, or a note that leaves out something that matters here, has its sentence in `number-rules.ts`. The rest of these pages is BoardGameGeek's data, but nothing in this part is.

- Only what the rules say belongs there. Many `tableNotes` judge how good a game is with that number, and those stay in the finder.
- The page for six has no such part. In December 2026 we read the 88 rulebooks that programs may open among the finder's games for five or six people. Ten changed something for five that people could choose by, and seven for six. We had asked for at least eight a page before we read them.
- For three and four we read 50 rulebooks, those of games that already had a note or a finding, and asked for eight again. Eleven were useful for three and 13 for four. The page for four shows the 12 whose rule holds for the fewest other numbers, so Not Alone is left out.
- Four is what many games are made for. So "the full game" is no reason to be here, and neither is a rule that the book gives for every number.
- The link beside a game leads to its rulebook, and the rule has to stand there. A heading may say no more than the rules do.
- Where the finder's `note` says that its facts or rules are for one edition, name that edition (`EDITIONS`). People may own another.
- Look at the rulebook of an older edition too, if many people own it. Where it says something else, or we can't tell, the sentence says which rules it means (Just One, Innovation, Colt Express, El Grande, Acquire).
- Keep it short, and in groups by what changes. It isn't a ranking, and the games aren't there because they are good with that number. So each group is in the order of the alphabet.
- It stands outside the A/B test `three-questions`, so both versions show it. Its links have `link_location` "own_list", which the test's counting query leaves out, and those to a source have `is_game_page` false.

## Lists for two or four players

The pages under `/lists/` each join two or four players with one more limit: how hard, how long, or a way of playing. They show BoardGameGeek's facts and votes, like the other lists of its top 1,000, and say in words how its users voted. `src/lib/vote-lists.ts` says for each page which games belong to it, how they are grouped, and its texts.

- To add a page, add an entry to `VOTE_LIST_PAGES`. Its address and its place in the sitemap follow. Give it to at least one other page as `related`, and choose an older page to lead to it.
- Add one only for words that people really search for. The tests ask for at least 8 games, and let a page share at most five of its first ten with the first ten of any other page.
- BoardGameGeek's labels are generous. `NOT_ABOUT_DECK_BUILDING` and `NOT_ABOUT_AREA_CONTROL` leave out games that have the label, but are about something else. Look through the table after a data update, and add what doesn't belong there.
- The texts name no game and give no number that isn't worked out, and nothing in them is written from BoardGameGeek's descriptions or ratings. Where a text says something about the whole list, a test holds the list to it.
- **A few older pages lead to each list.** `linkedFrom` names those with the finder on them, which show the link under their opening (`SeeAlso`), at most two each. Those in `question-pages.ts` have it in their `related`. Choose pages whose readers would want the list, such as card games for the quick ones. The pages in `SHORT_FINDERS` can't have such links while the A/B test `three-questions` runs, because they would stand above the games. The pages for two and four players name all the lists for their number at their foot (`SeoFooter`).
- The link behind a list about a mechanic goes to that mechanic's own page (`finder.path`), where a second mechanic narrows the list. The page of co-ops is in the A/B test, but a visit through a link with filters isn't.
- They are under `/lists/` and not `/best/`, so that the queries that count arrivals can tell them from the older pages. `page_viewed` has `page` "lists_<slug>" and `page_type` "lists".
- **All other pages with BoardGameGeek's data lead to every list too** (`links-to-vote-lists.tsx`). The home page names them right below the finder, outside the A/B test, because few visitors get as far as its foot. The others have them at their foot. A new list appears in both places by itself.

## Dates in the sitemap

Search engines use a page's date (`lastmod`) to decide whether to read it again, and stop trusting dates that turn out wrong. So each date is that of the page's own last change, or of BoardGameGeek's data if the page shows it and it is newer. After the weekly update there is nothing to do.

- **When you change what a page says or links to, or add a page, move its path to the current time (UTC) in `src/lib/page-dates.ts`.** Shared parts count for every page that shows them, except the footer.
- If that is forgotten, "Tell Bing about changed pages" shows a warning after the release. Tests ask for a date for each list under `/board-games/` and `/lists/`.

## A/B tests

A test shows each visitor one of two versions and records which one they saw. None is running unless its key is `true` in `src/lib/experiments.ts`.

1. Add the test's key there with the value `false`.
2. Wrap everything that differs or moves, in a client component:

   ```tsx
   <Experiment
     name="my-test"
     control={<Today />}
     loadTest={async () => {
       const { New } = await import("./new");
       return <New />;
     }}
   >
     <WhatBothHaveBelowIt />
   </Experiment>
   ```

   Where only behaviour differs, use `useVariant("my-test")`, which returns `"control"`, `"test"`, or `undefined` for the normal version, not seen as part of the test.
3. To start, set the key to `true` and deploy. To stop, set it to `false`, or delete the key and the losing version.

Good to know:

- The version is drawn by lot on the first visit. The browser keeps that one word in localStorage, under `ab-test.<key>`, so it stays the same on every visit. It goes when the test ends. PostHog counts someone who returns on another day as a new person, but in the same version. No PostHog feature flag is involved. To see a version yourself, put `test` or `control` there.
- A visitor with the test version sees a pale block in its place until it is there. If that takes over 3 seconds, on the first page or after a click inside the site, they get the normal version. Without localStorage everyone does, and isn't counted.
- The served HTML always shows the normal version. Robots aren't singled out: Google asks sites not to treat its robot differently, and PostHog and our counting query leave robots out.
- While a test is off, the page carries only its switch, about 1 KB. `loadTest` fetches the rest.
- If PostHog can't be reached, visitors still get their version, but nothing about them is recorded.
- **Count people from their first `$pageview` with `$feature/<key>` on a page with the test**, not from `experiment_viewed`. While a test runs, every event has that property. Visitors who leave before the test version appears never send `experiment_viewed`, so counting from there would hide them and favour the test version.
- `experiment_viewed` says who really saw a version, with `experiment` and `variant`. PostHog's own Experiments page starts from an event like it, so its numbers aren't ours.
- Clicks are only comparable if both versions ask the same number of them. `is_game_page` on `external_link_clicked` is false for the finder's links that only back up a fact, and those don't count as going on to a game.
- Don't change a test while it runs. Give the changed test a new key. A repair that reaches both versions at the same moment, and helps both alike, leaves the test fair. If it changes how many people go on to a game, the count starts again on the day it goes live.

### three-questions

The finder above the list, against only the list, on the pages in `SHORT_FINDERS` (`src/lib/evening-finder.ts`): home, players, complexity, cooperative and solo. It asks three questions, and none that the page has already answered. Pages about a theme or another mechanic aren't in it, because the finder can't ask about those. A visit through a link with filters or a shared list isn't either.

Each of its games leads to the game's own page, as many clicks away as in the list: on the name in a wide window, and on a phone with the button "See this game" on the card, or with the link inside the opened card. Keep it that way, or the count isn't fair. Both cards take the button from `see-game-link.tsx`. Its clicks are counted like those on the link inside, and have `is_card_button`.

On `external_link_clicked`, a click on one of the three games has `finder_location` "home" or "list_page". On the finder's own page it is "finder_page", and in the list there is none. The pages under `/board-games/` send none either, with `link_location` "own_list", and the counting query leaves them out. The counting query holds these pages and the filters in `HAS_FILTERS` by name, so change it with them.

Until the test ends, the links to our own lists at the foot of its pages come without the one to the finder (`linksFinder` in `seo-footer.tsx`), because the finder is what the test is about. Clicks on the links at the foot of any page send `own_list_link_clicked` and `finder_link_clicked` with `link_location` "list_foot", which no counting query takes for going on to a game. Those to the lists under `/lists/` send nothing of ours, as elsewhere.

## The About page

`/about` says who looks after the site, how the finder picks, where the facts come from, what it records about a visit and what it doesn't do today. A link at the foot of every other page leads to it (`AboutLink`). **Every line on it has to be true**, so change it together with what it describes: the finder's rules, the weekly update, how our own facts are checked, and above all the last section, on the day that the site shows an ad or a link that earns.

It names nobody. To show a name, set `SITE_OWNER` in `src/lib/site.ts`, and "for its owner" becomes "for its owner, <name>". To show an email address for questions about records, set `SITE_CONTACT` there.

## The "not found" page

`src/app/not-found.tsx` is what people see at an address that the site doesn't have. It leads on to the finder, the lists by number of players and the home page.

- Next.js sends it along with every other page. So keep it short, and import no client component that the other pages don't load anyway.
- PostHog gets a `$pageview` for it, with the address that was asked for and the title "Page not found". Before this page, the title was "404: This page could not be found." or the home page's, so find older ones by their address. Count them before you add a redirect.
- `landingPageMetadata` calls `notFound()` for an address that it doesn't know. Without that, the page would name the home page as its own address and allow search engines to list it.

## When a browser translates the page

Google's translator, which Chrome uses too, puts an element of its own in the place of each text. If React then takes such a text out, or puts something in front of it, the whole page is lost. It also reads each text only once, and puts its translation in later, when the text comes near the screen. If React has changed the text in its place by then, the translation of the old one goes in, and a game shows its old score. So:

- **A text that changes is a `ChangingText`, as one string:** `` <ChangingText>{`${count} games`}</ChangingText> ``. It gets a new element with each new text. In a new button, use `ButtonText`, which lets a click through, so that PostHog records the button with its whole text. The buttons whose text already stood in a `<span>`, such as "Save for game night", have a plain `ChangingText`, so that the records of their clicks stay as they were.
- **A sentence in several elements, one of which changes, gets a `key` with everything that changes in it**, like `GameCount`. The translator moves words from one element to another, and in Korean "32 of 1000 games" became "321000". Don't put the key on something that can have the focus.
- A text that comes and goes is alone in its element. A group that comes and goes is a `<span>`, not a fragment with text in it.
- A text that never changes needs nothing. But it has to be in the page: what CSS adds with `content` stays in English.

Without a translator, nobody sees a difference. No test guards this. To try it, translate a page, use its controls **before** you scroll, and only then scroll down the list.

## What we record

`instrumentation-client.ts` starts PostHog without cookies, replays, heatmaps or profiles, and nothing of it stays in the browser (`cookieless_mode: "always"`). The part "What it records about your visit" on `/about` tells visitors so, and "Privacy" at the foot of every other page leads there. **Change the two together.**

- **PostHog's project setting "Enable cookieless tracking" has to be on** (Settings > Project > Web analytics). Without it, PostHog throws every event away.
- PostHog's server makes the visitor number from the address, the browser and the day. Someone who comes back tomorrow, or changes from wifi to mobile data, counts as a new person. Two people with the same browser behind one address count as one on that day.
- Events have no address, place or full browser line. Count countries by `$timezone`.
- The browser sends no `$session_id`. PostHog's server adds one.
- Where a visitor came from (`utm_*`, `$referrer`) is only sure on their first `$pageview`. A later page doesn't know it any more.
- `$web_vitals` needs a session in the browser in this version of `posthog-js`, so none arrive.
- "Don't record my visits" on `/about` sets `leave-my-visits-out` in localStorage. PostHog then doesn't start, and the visitor is in no A/B test. PostHog's own `opt_out_capturing` does nothing in this mode.
- Safari deletes localStorage after seven days of use without a visit to the site (https://webkit.org/?p=10218). It then forgets that choice, the `?internal=1` mark and the version of an A/B test.
- `?internal=1` in an address marks a browser as our own, and `?internal=0` undoes it. The mark is `internal-visits` in localStorage, and every event from there has `is_internal`.
- `clearOldRecords` removes the visitor number that PostHog kept in browsers before, and the versions of tests that have ended.
- The last lines on older records can go 30 days after this went live, once the replays are deleted. Then say what is left: PostHog keeps the profiles of visitors from before until somebody deletes them, and the first events go on 3 April 2027.

## The page on rulebook lengths

`/how-long-are-board-game-rulebooks` compares the reading time of each rulebook with the playing time. It runs only on `src/data/rulebooks.json`. **Keep BoardGameGeek's data and links, and the rulebooks' own words, out of it.**

`words` counts what a new group has to read before its first standard game. That leaves out solo games and variants, optional help, strategy tips, later missions, summaries, background stories, credits and words in pictures. Lists that explain single cards or tokens are left out if a game usually shows only some of them. Use the same rule for every game, or the comparison means nothing. A game stays out if a new group has to go to another booklet, sheet, app or card for the setup or for rules of its first game. If the other piece only explains single cards or tiles, the game stays in with a `note`, and so it does for what stands on its own boards and cards, like the cost of a unit. Check that the publisher doesn't ask robots to stay out of its rulebooks, on the site that holds the file and on the publisher's own.

The playing time has to be for the same game as the words. Both games called The Crew count the rules for a first mission, so they have the five minutes that their rulebooks give for one, and not the 20 of a whole game. A time in the rulebook wins over the publisher's page. The page works out most of its numbers. `src/lib/rulebooks.test.ts` fails if one of its two claims stops being true: that the rules typically take about a fifth as long to read as the game takes to play, with a median of 17% to 26% for each length of game, and that only the two games called The Crew take longer to read than a first game takes to play. The numbers under "Checks" on the page are typed in, so change them when rulebooks are added.

## The page on who goes first

`/who-goes-first-in-board-games` counts how 174 English rulebooks pick who takes the first turn. It runs on `src/data/first-players.json`, and takes the ages from `finder-games.json`. **Keep BoardGameGeek's data and links out of it.** The button at the top shows one of the playful rules at random and sends `starting_rule_picked`.

`way` answers one question: how does the rulebook tell a new group to pick who takes the first turn of its first standard game? Use the same rule for every game, or the shares mean nothing:

- `playful`: something about the players' lives or looks that isn't their age, such as what someone did last, or who is the tallest.
- `youngest`, `oldest`: by age.
- `chance`: "randomly", a dice roll, or a card or token drawn only to pick someone.
- `pick`: the players choose, also where the book only says to determine a starting player.
- `game`: the game's own pieces, roles or places decide, such as the lowest starting card.
- `nobody`: all act at once, or as a team with no fixed first player.
- `silent`: somebody has to begin, and the book doesn't say who.
- If a book names two ways, the first one counts. A dealer or first judge counts as the first player. Ties, variants, solo games and later rounds don't count.

`who` gives a playful rule in our own words, as short as it can be said without changing it. It goes on after "Whoever". Put the rulebook's words in quotation marks only where they are exactly the same. The playful ones stand first in the file, the best at the top, and the page keeps that order.

The page works out its main numbers, and `src/lib/first-players.test.ts` fails if what it says about them stops being true. In "How this was counted", the numbers of the checks, of the books that also allow chance and of the 62 better-known games are typed in, so change them by hand when a game is added.

## What ChatGPT opens

When somebody asks ChatGPT a question, its robot `ChatGPT-User` may open a page of ours, also if nobody clicks afterwards. It runs no scripts, so PostHog can't see it. `src/proxy.ts` tells PostHog about each such visit, and about those of `OAI-SearchBot`, which collects pages for ChatGPT's search. **Nobody else's request may pass through that file:** the `matcher` in it lets only these two names in, and every page and script stays the same with or without it.

The record is sent after the page. It is the event `robot_page_opened`, with no person:

- `robot`: the name. `robot_confirmed`: true if the visit came from one of the addresses that OpenAI publishes for this robot, false if not, and missing if the list couldn't be read. The visitor's address itself isn't recorded.
- `page_path`, and `finder_answers` for the finder, such as "?players=4&time=60". Nothing else in the address is recorded.
- `page_status`: 404 for a page that doesn't exist. A second, short request for the same path finds this out, without what follows the "?".

Give the event no `$host` and no `$session_id`: the queries that count people take only events that have ours, and so leave this one out. To stop recording, delete `src/proxy.ts`.
