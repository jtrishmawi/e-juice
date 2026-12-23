import { useCallback, useMemo, useSyncExternalStore } from "react";
import { z } from "zod/v4";

const STORAGE_KEY = "bottle-sizes";
/** Tells this tab about its own changes: `storage` only fires in the others. */
const CHANGE_EVENT = "bottle-sizes-change";

export const DEFAULT_BOTTLE_SIZE = 75;

const sizesSchema = z.array(z.number().positive()).min(1);

const parseSizes = (stored: string | null) => {
  try {
    const { data } = sizesSchema.safeParse(JSON.parse(stored ?? "null"));
    return data ?? [DEFAULT_BOTTLE_SIZE];
  } catch {
    return [DEFAULT_BOTTLE_SIZE];
  }
};

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
};

/** Some browser settings block storage, which must not break the calculator. */
const readStorage = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/** The bottle sizes kept in this browser, in mL, smallest first. */
export function useBottleSizes() {
  const stored = useSyncExternalStore(subscribe, readStorage, () => null);
  const sizes = useMemo(() => parseSizes(stored), [stored]);

  /** Returns whether the size could be saved. */
  const addSize = useCallback((size: number) => {
    const all = new Set([...parseSizes(readStorage()), size]);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...all].sort((a, b) => a - b))
      );
    } catch {
      return false;
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  }, []);

  return { sizes, addSize };
}
