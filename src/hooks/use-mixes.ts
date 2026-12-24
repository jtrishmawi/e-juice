import { send, Stock } from "@/hooks/use-stock";
import { isRunning, MixSearch } from "@/models/Mix";
import { Flavor } from "@/models/Vial";
import { useCallback, useEffect, useRef, useState } from "react";

const POLL_INTERVAL = 3000;
const MAX_FAILED_POLLS = 5;

const UNREACHABLE: MixSearch = {
  status: "failed",
  error: "Le serveur ne répond pas. Réessayez plus tard.",
};

/** The server forgets it when it restarts. */
const INTERRUPTED: MixSearch = {
  status: "failed",
  error: "La recherche s'est arrêtée. Réessayez.",
};

/**
 * Follows the search that the server makes for the mixes. Apart from the
 * changes of the stock, which it must not hold back for minutes.
 */
export const useMixes = ({ status, refresh }: Stock) => {
  const [search, setSearch] = useState<MixSearch>({ status: "none" });
  const [isStarting, setIsStarting] = useState(false);
  /** Grows with every start, to drop an answer that was asked for before it. */
  const version = useRef(0);
  const isLoading = useRef(false);
  const failedPolls = useRef(0);

  const isConnected = status === "ready";
  const isSearching = isRunning(search);

  const load = useCallback(() => {
    if (isLoading.current) return;
    isLoading.current = true;
    const asked = version.current;
    void send<{ search: MixSearch }>("/api/mixes").then((answer) => {
      isLoading.current = false;
      if (asked !== version.current) return;

      const found = answer?.search;
      if (found) {
        failedPolls.current = 0;
        setSearch((current) => {
          if (isRunning(current)) {
            return found.status === "none" ? INTERRUPTED : found;
          }
          // Old news for who did not follow that search.
          return found.status === "failed" ? current : found;
        });
      } else if (answer?.status === 401) {
        // It finds out that the session expired.
        void refresh();
      } else if (++failedPolls.current >= MAX_FAILED_POLLS) {
        setSearch((current) => (isRunning(current) ? UNREACHABLE : current));
      }
    });
  }, [refresh]);

  // It can have been started before, or from another device.
  useEffect(() => {
    if (!isConnected) return;
    load();
    const reload = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [isConnected, load]);

  useEffect(() => {
    if (!isConnected || !isSearching) return;
    failedPolls.current = 0;
    const timer = setInterval(load, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [isConnected, isSearching, load]);

  // The tastes it found are part of the stock.
  const { status: step } = search;
  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current === "tasting" && step !== "tasting") void refresh();
    lastStep.current = step;
  }, [step, refresh]);

  /** Without a flavor, the server draws one. */
  const start = async (flavor: Flavor | null) => {
    if (isStarting || isSearching) return;
    setIsStarting(true);
    version.current++;
    const answer = await send<{ search: MixSearch }>("/api/mixes", "POST", {
      flavor,
    });
    version.current++;
    setIsStarting(false);

    if (answer?.search) {
      setSearch(answer.search);
    } else if (answer?.status === 401) {
      void refresh();
    } else {
      setSearch(
        answer?.error ? { status: "failed", error: answer.error } : UNREACHABLE
      );
    }
  };

  return { search, isBusy: isStarting || isSearching, start };
};
