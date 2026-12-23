import { Vial } from "@/models/Vial";
import { useCallback, useEffect, useRef, useState } from "react";

const TIMEOUT = 10_000;

type Answer = { status: number; error?: string; vials?: Vial[] };

/** Missing when the server does not answer, or not as expected. */
const send = async (
  path: string,
  method = "GET",
  body?: unknown
): Promise<Answer | undefined> => {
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

type VialsState = {
  status: "loading" | "ready" | "disconnected" | "unreachable";
  /** Kept when the session expires, to go on after connecting again. */
  vials?: Vial[];
};

/** The vials kept on the server, for one screen. */
export const useVials = () => {
  const [state, setState] = useState<VialsState>({ status: "loading" });
  /** Grows with every change, to drop a list that was asked for before it. */
  const version = useRef(0);

  /** Returns whether the server gave the list. */
  const load = useCallback(() => {
    const asked = version.current;
    return send("/api/vials").then((answer) => {
      const isLoaded = !!answer?.vials;
      if (asked !== version.current) return isLoaded;

      if (answer?.vials) {
        setState({ status: "ready", vials: answer.vials });
      } else if (isUnauthorized(answer)) {
        setState(({ vials }) => ({ status: "disconnected", vials }));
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

  /** Returns the new list, or why nothing changed. */
  const change = async (
    path: string,
    method: "POST" | "PUT" | "DELETE",
    body?: unknown
  ): Promise<{ vials: Vial[] } | { error: string; isGone?: boolean }> => {
    version.current++;
    const answer = await send(path, method, body);
    version.current++;

    if (answer?.vials) {
      setState({ status: "ready", vials: answer.vials });
      return { vials: answer.vials };
    }
    if (isUnauthorized(answer)) {
      setState(({ vials }) => ({ status: "disconnected", vials }));
      return { error: "Votre connexion avait expiré. Réessayez." };
    }
    // The change may have been made, and only its answer lost.
    const isGone = answer?.status === 404;
    if (!answer || isGone) void load();
    return {
      isGone,
      error:
        answer?.error ??
        "Le serveur ne répond pas. Vérifiez la liste avant de réessayer.",
    };
  };

  return { ...state, retry, connect, disconnect, change };
};
