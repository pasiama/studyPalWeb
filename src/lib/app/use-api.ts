"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api, errorMessage, responseCache } from "./client";

type State = { path: string | null; body?: unknown; error?: string; status?: number };

/**
 * Reads a GET endpoint. Shows the last known response at once, then refreshes it.
 * Pass null to wait. `data` is the response's `data`; `body` is the whole response.
 */
export function useApi<T, Body extends { data: T } = { data: T }>(path: string | null) {
  const [state, setState] = useState<State>({ path: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    const ctl = new AbortController();
    api<Body>(path, { signal: ctl.signal }).then(
      (body) => {
        responseCache.set(path, body);
        if (!ctl.signal.aborted) setState({ path, body });
      },
      (e) => {
        if (!ctl.signal.aborted)
          setState({ path, error: errorMessage(e), status: e instanceof ApiError ? e.status : undefined });
      },
    );
    return () => ctl.abort();
  }, [path, tick]);

  const mine = state.path === path ? state : null;
  const body = (mine?.body ?? (path ? responseCache.get(path) : undefined)) as Body | undefined;
  return {
    data: body?.data,
    body,
    error: mine?.error,
    status: mine?.status,
    loading: !!path && !body && !mine?.error,
    reload: useCallback(() => setTick((t) => t + 1), []),
  };
}

export type Query<T> = Pick<ReturnType<typeof useApi<T>>, "data" | "error" | "status" | "loading" | "reload">;
