import type { ComponentProps } from "react";
import { EXPERIMENTS } from "@/lib/experiments";
import { ExperimentArea } from "./experiment-area";

/**
 * Shows one of two versions. While the test is off, this is only the normal one, and the browser
 * loads nothing of the other.
 */
export function Experiment(props: ComponentProps<typeof ExperimentArea>) {
  if (EXPERIMENTS[props.name]) return <ExperimentArea {...props} />;
  return (
    <>
      {props.control}
      {props.children}
    </>
  );
}
