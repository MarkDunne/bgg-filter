import { useMemo, useSyncExternalStore } from "react";
import { parsePutAside, type PutAside } from "@/lib/evening-finder";

const STORAGE_KEY = "finder-put-aside";

const listeners = new Set<() => void>();
/** Stands in for the storage of a browser that doesn't allow any. */
let unsaved: string | null = null;

function read(): string {
  if (unsaved !== null) return unsaved;
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function write(games: PutAside[]) {
  const text = JSON.stringify(games);
  try {
    window.localStorage.setItem(STORAGE_KEY, text);
    unsaved = null;
  } catch {
    unsaved = text;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab of the same browser changes the list.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The finder's games that this visitor has or doesn't want, oldest first. Kept in their browser. */
export function usePutAside(): [PutAside[], (games: PutAside[]) => void] {
  const text = useSyncExternalStore(subscribe, read, () => "");
  return [useMemo(() => parsePutAside(text), [text]), write];
}
