import { assignVariants, LONGEST_WAIT, RUNNING } from "@/lib/experiments";
import { LEFT_OUT_KEY, VERSION_KEY } from "@/lib/visit-records";

/**
 * Goes first in <body>. Adds nothing to the page while no test is running. Its styles hide the
 * normal version from visitors with the test one, who see a pale block until the page is awake.
 */
export function ExperimentScript() {
  if (RUNNING.length === 0 || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return null;

  const args = JSON.stringify([RUNNING, VERSION_KEY, LEFT_OUT_KEY, LONGEST_WAIT]).slice(1, -1);
  const css = RUNNING.map((key) => {
    const waiting = `[data-test~="${key}"] [data-experiment="${key}"][data-variant="served"]`;
    return (
      `${waiting}{visibility:hidden}` +
      `${waiting}::before{content:"";visibility:visible;display:block;height:20rem;border-radius:1rem;background:var(--muted)}`
    );
  }).join("");

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <script
        dangerouslySetInnerHTML={{
          __html: `(${assignVariants.toString()})(${args})`,
        }}
      />
    </>
  );
}
