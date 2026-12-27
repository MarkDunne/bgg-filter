import { useCallback, useEffect, useState } from "react";
import { descriptionGroup, type Descriptions } from "@/lib/descriptions";

const TIMEOUT_MS = 15_000;

const loaded = new Map<number, Descriptions>();
const loading = new Map<number, Promise<Descriptions>>();

async function fetchGroup(group: number): Promise<Descriptions> {
  const response = await fetch(`/descriptions/${group}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Descriptions answered ${response.status}`);
  const descriptions: Descriptions = await response.json();
  loaded.set(group, descriptions);
  return descriptions;
}

function loadGroup(group: number): Promise<Descriptions> {
  let request = loading.get(group);
  if (!request) {
    request = fetchGroup(group).finally(() => loading.delete(group));
    loading.set(group, request);
  }
  return request;
}

type State = { status: "loading" | "failed" } | { status: "ready"; text: string };

function readLoaded(gameId: number): State {
  const descriptions = loaded.get(descriptionGroup(gameId));
  return descriptions
    ? { status: "ready", text: descriptions[gameId] ?? "" }
    : { status: "loading" };
}

/** Loads a game's description. Give the component that uses it the game's ID as its key. */
export function useDescription(gameId: number) {
  const [state, setState] = useState(() => readLoaded(gameId));
  const isLoading = state.status === "loading";

  useEffect(() => {
    if (!isLoading) return;
    let isCurrent = true;
    loadGroup(descriptionGroup(gameId)).then(
      () => isCurrent && setState(readLoaded(gameId)),
      () => isCurrent && setState({ status: "failed" })
    );
    return () => {
      isCurrent = false;
    };
  }, [gameId, isLoading]);

  const retry = useCallback(() => setState({ status: "loading" }), []);
  return { state, retry };
}
