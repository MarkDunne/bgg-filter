"use client";

import { useState, useSyncExternalStore } from "react";
import { ChangingText } from "@/components/changing-text";
import { isLeftOut, leaveOut, onLeftOutChange } from "@/lib/visit-records";

/** Lets a visitor stop the records of their visits, and start them again. */
export function LeaveOutButton() {
  const leftOut = useSyncExternalStore(onLeftOutChange, isLeftOut, () => false);
  const [failed, setFailed] = useState(false);

  const change = () => {
    const isKept = leaveOut(!leftOut);
    setFailed(!isKept);
    // Recording can only start with a page
    if (isKept && leftOut) window.location.reload();
  };

  return (
    // The class keeps PostHog from recording the press itself
    <div className="ph-no-capture space-y-2">
      <button
        type="button"
        onClick={change}
        className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-muted"
      >
        <ChangingText>{leftOut ? "Record my visits again" : "Don’t record my visits"}</ChangingText>
      </button>
      <p role="status" className="text-sm text-muted-foreground">
        <ChangingText>
          {failed
            ? "Your browser doesn’t let this site keep that choice, so it can’t be done here."
            : leftOut
              ? "Visits from this browser are no longer recorded. Some browsers, such as Safari, can forget this choice after a week without a visit here. Then press the button again."
              : ""}
        </ChangingText>
      </p>
    </div>
  );
}
