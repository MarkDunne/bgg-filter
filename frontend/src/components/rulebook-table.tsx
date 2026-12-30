"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { TableFrame } from "@/components/table-frame";
import {
  percentText,
  playText,
  sortRows,
  wholeMinutes,
  type RulebookRow,
  type SortKey,
} from "@/lib/rulebooks";

const COLUMNS: { key: SortKey; label: string; unit?: string; width: string }[] = [
  { key: "name", label: "Game", width: "" },
  { key: "words", label: "Words", width: "w-[18%] sm:w-[14%]" },
  { key: "readMinutes", label: "Read", unit: "min", width: "w-[14%]" },
  { key: "playMinutes", label: "Play", unit: "min", width: "w-[20%] sm:w-[17%]" },
  { key: "share", label: "Share", width: "w-[15%] sm:w-[13%]" },
];

/** The share of a time for each player depends on how many play. */
const remarks = (row: RulebookRow) =>
  [row.note, row.minutesEach && `Share at ${row.maxPlayers} players`].filter(Boolean).join(". ");

export function RulebookTable({ rows }: { rows: RulebookRow[] }) {
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({
    key: "words",
    descending: true,
  });

  const sortBy = (key: SortKey) => {
    const descending = key === sort.key ? !sort.descending : key !== "name";
    setSort({ key, descending });
    track("rulebook_table_sorted", { sort_by: key, descending });
  };

  return (
    <TableFrame label={`All ${rows.length} rulebooks`} hasControls>
      {/* At least 14.4 of its lines wide: 288px with normal text, and more when only the letters grow */}
      <table className="w-full min-w-[14.4lh] table-fixed text-sm">
        <caption className="sr-only">
          Words in each rulebook, minutes to read them, minutes to play the game, and reading time as
          a share of playing time
        </caption>
        <thead className="border-b">
          <tr>
            {COLUMNS.map(({ key, label, unit, width }) => {
              const isSorted = key === sort.key;
              const Arrow = sort.descending ? ArrowDown : ArrowUp;
              return (
                <th
                  key={key}
                  scope="col"
                  aria-sort={isSorted ? (sort.descending ? "descending" : "ascending") : undefined}
                  className={cn("p-0 text-xs font-medium text-muted-foreground", width)}
                >
                  <button
                    type="button"
                    onClick={() => sortBy(key)}
                    className={cn(
                      "flex min-h-12 w-full cursor-pointer items-center gap-0.5 leading-tight hover:text-foreground",
                      // On phones the arrow stands under the word, which has no room beside it
                      key === "name"
                        ? "pl-3 text-left sm:pl-4"
                        : "justify-end pr-2 text-right max-sm:flex-col max-sm:items-end max-sm:justify-center max-sm:gap-0 sm:pr-4",
                      isSorted && "text-foreground"
                    )}
                  >
                    <span>
                      {label}
                      {unit && <span className="block font-normal">{unit}</span>}
                    </span>
                    {isSorted && <Arrow className="h-3 w-3 shrink-0" aria-hidden="true" />}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y">
          {sortRows(rows, sort.key, sort.descending).map((row) => (
            <tr key={row.name} className="align-top">
              {/* On the smallest phones and with large text, a long word like "Photosynthesis" goes on in a second line */}
              <th
                scope="row"
                className="py-2.5 pl-3 pr-1 text-left font-normal max-[359px]:hyphens-auto max-[359px]:wrap-break-word group-data-wider:hyphens-auto group-data-wider:wrap-break-word sm:pl-4"
              >
                <a
                  href={row.rulebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  translate="no"
                  className="font-medium text-foreground underline decoration-border underline-offset-2 hover:text-primary hover:decoration-primary"
                >
                  {row.name}
                </a>
                {remarks(row) && (
                  <span className="mt-0.5 block text-xs text-muted-foreground">{remarks(row)}</span>
                )}
              </th>
              <td className="py-2.5 pr-2 text-right tabular-nums sm:pr-4">
                {row.words.toLocaleString("en-US")}
              </td>
              <td className="py-2.5 pr-2 text-right font-medium tabular-nums sm:pr-4">
                {wholeMinutes(row.readMinutes)}
              </td>
              <td className="py-2.5 pr-2 text-right tabular-nums sm:pr-4">{playText(row)}</td>
              <td className="py-2.5 pr-2 text-right tabular-nums sm:pr-4">
                {percentText(row.share)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}
