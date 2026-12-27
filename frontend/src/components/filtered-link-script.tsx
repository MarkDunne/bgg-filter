import { FILTER_PARAMS } from "@/lib/filter-games";

const HAS_FILTERS = `[?&](${[...FILTER_PARAMS, "shortlist"].join("|")})=`;

/**
 * Marks a visit through a link with filters before the page is drawn. The served list is then the
 * wrong one, so phones, which show it at once, keep its place blank (see globals.css) until
 * GameExplorer has the right one. Without a sign of that within 3 seconds, they show what is there.
 */
export function FilteredLinkScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `if(/${HAS_FILTERS}/.test(location.search)){document.documentElement.dataset.filteredLink="";setTimeout(function(){delete document.documentElement.dataset.filteredLink},3000)}`,
      }}
    />
  );
}
