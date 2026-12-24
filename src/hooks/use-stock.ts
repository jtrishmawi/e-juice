import { Bottle } from "@/models/Bottle";
import { FlavorTastes, KeptMix } from "@/models/Mix";
import { FlavorRating } from "@/models/Rating";
import { Vial } from "@/models/Vial";
import { useCallback, useEffect, useRef, useState } from "react";

const TIMEOUT = 10_000;

type StockData = {
  vials: Vial[];
  bottles: Bottle[];
  tastes: FlavorTastes[];
  ratings: FlavorRating[];
  keptMixes: KeptMix[];
};

type Answer<Content = StockData> = {
  status: number;
  error?: string;
} & Partial<Content>;

/** Missing when the server does not answer, or not as expected. */
export const send = async <Content = StockData>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<Answer<Content> | undefined> => {
  try {
    const response = await fetch(path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const content = response.status === 204 ? {} : await response.json();
    return { ...content, status: response.status };
  } catch {
    return undefined;
  }
};

const isUnauthorized = (answer: Answer | undefined) => answer?.status === 401;

/** The lists stay when the session expires, to go on after. */
type StockState = {
  status: "loading" | "ready" | "disconnected" | "unreachable";
} & Partial<StockData>;

const getReadyState = ({
  vials,
  bottles,
  tastes,
  ratings,
  keptMixes,
}: Answer): StockState => ({
  status: "ready",
  vials,
  bottles,
  tastes,
  ratings,
  keptMixes,
});

const expire = (current: StockState): StockState => ({
  ...current,
  status: "disconnected",
});

type ChangeResult =
  | { vials: Vial[] }
  | { error: string; isGone: boolean; isUnanswered: boolean };

/** The vials and bottles kept on the server, for the whole page. */
export const useStock = () => {
  const [state, setState] = useState<StockState>({ status: "loading" });
  /** Grows with every change, to drop a list that was asked for before it. */
  const version = useRef(0);
  const lastChange = useRef<Promise<unknown>>(Promise.resolve());

  /** Returns whether the server gave the list. */
  const load = useCallback(() => {
    const asked = version.current;
    return send("/api/vials").then((answer) => {
      const isLoaded = !!answer?.vials;
      if (asked !== version.current) return isLoaded;

      if (answer?.vials) {
        setState(getReadyState(answer));
      } else if (isUnauthorized(answer)) {
        setState(expire);
      } else {
        // A list that is already there stays.
        setState((current) =>
          current.status === "loading" ? { status: "unreachable" } : current
        );
      }
      return isLoaded;
    });
  }, []);

  useEffect(() => {
    void load();
    // Another device can have changed the list in the meantime.
    const reload = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [load]);

  const retry = () => {
    setState({ status: "loading" });
    return load();
  };

  /** The answer is missing when the list could not be loaded either. */
  const connect = async (password: string) => {
    const answer = await send("/api/session", "POST", { password });
    if (answer?.status === 204 && !(await load())) return undefined;
    return answer;
  };

  /** Returns whether it worked. */
  const disconnect = async () => {
    version.current++;
    const answer = await send("/api/session", "DELETE");
    if (answer?.status !== 204) return false;
    version.current++;
    setState({ status: "disconnected" });
    return true;
  };

  const applyChange = async (
    path: string,
    method: "POST" | "PUT" | "DELETE",
    body?: unknown
  ): Promise<ChangeResult> => {
    version.current++;
    const answer = await send(path, method, body);
    version.current++;

    if (answer?.vials) {
      setState(getReadyState(answer));
      return { vials: answer.vials };
    }

    const isGone = answer?.status === 404;
    if (isUnauthorized(answer)) {
      setState(expire);
      return {
        error: "Votre connexion avait expiré. Réessayez.",
        isGone,
        isUnanswered: false,
      };
    }
    // The change may have been made, and only its answer lost.
    if (!answer || isGone) void load();
    return {
      isGone,
      isUnanswered: !answer,
      error:
        answer?.error ??
        "Le serveur ne répond pas. Vérifiez la liste avant de réessayer.",
    };
  };

  /**
   * Returns the new vials, or why nothing changed. One at a time: an answer that
   * came late would bring back an old list.
   */
  const change = (...parameters: Parameters<typeof applyChange>) => {
    const result = lastChange.current.then(() => applyChange(...parameters));
    lastChange.current = result;
    return result;
  };

  return { ...state, refresh: load, retry, connect, disconnect, change };
};

export type Stock = ReturnType<typeof useStock>;
