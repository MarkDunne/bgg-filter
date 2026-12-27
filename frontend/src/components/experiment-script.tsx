import { assignVariants, RUNNING } from "@/lib/experiments";

/** Goes first in <body>. Adds nothing to the page while no test is running. */
export function ExperimentScript() {
  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (RUNNING.length === 0 || !posthogKey) return null;

  const args = JSON.stringify([RUNNING, `ph_${posthogKey}_posthog`]).slice(1, -1);
  const css = RUNNING.map(
    (key) =>
      `[data-test~="${key}"] [data-experiment="${key}"][data-variant="control"]{visibility:hidden}`
  ).join("");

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
