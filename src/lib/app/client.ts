"use client";

import { API_URL } from "./config";
import { EXPIRY_MARGIN, secondsLeft } from "./jwt";

export class ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status, or 0 when the server couldn't be reached. */
    readonly status: number,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    readonly data: Record<string, any> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const OFFLINE = "Can't reach StudyPal. Check your internet connection and try again.";

let accessToken: string | null = null;
let inflight: Promise<string | null> | null = null;
/** Last good response per path, so going back to a page shows it straight away. Belongs to one person. */
export const responseCache = new Map<string, unknown>();
const signedOutListeners = new Set<() => void>();

export function setAccessToken(token: string | null) {
  if (!token) responseCache.clear();
  accessToken = token;
}

/** Runs when the backend has ended the session (expired, revoked or password reset). */
export function onSignedOut(fn: () => void) {
  signedOutListeners.add(fn);
  return () => {
    signedOutListeners.delete(fn);
  };
}

async function requestToken(stale: string | null): Promise<string | null> {
  const run = async () => {
    const res = await fetch("/api/session/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stale }),
    });
    if (res.status === 401) return null;
    if (!res.ok) throw new ApiError(OFFLINE, 0);
    return (await res.json()).accessToken as string;
  };
  // One refresh at a time across every open tab.
  return navigator.locks ? navigator.locks.request("studypal-refresh", run) : run();
}

function refresh(stale: string | null) {
  inflight ??= requestToken(stale)
    .then((token) => {
      accessToken = token;
      return token;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Returns a usable access token, or null when nobody is signed in. */
export async function getAccessToken(): Promise<string | null> {
  if (secondsLeft(accessToken) > EXPIRY_MARGIN) return accessToken;
  if (!accessToken) {
    const res = await fetch("/api/session").catch(() => null);
    if (!res?.ok) throw new ApiError(OFFLINE, 0);
    const session = await res.json();
    if (session.accessToken) return (accessToken = session.accessToken);
    if (!session.signedIn) return null;
  }
  return refresh(accessToken);
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON body, or FormData for uploads. */
  body?: unknown;
  /** Set false for public endpoints such as login. */
  auth?: boolean;
  signal?: AbortSignal;
};

/** Calls the backend. `path` is relative to `/api`, e.g. `/auth/me`. */
export async function api<T>(path: string, { method = "GET", body, auth = true, signal }: Options = {}): Promise<T> {
  const send = async (token: string | null) => {
    const isForm = body instanceof FormData;
    try {
      return await fetch(`${API_URL}${path}`, {
        method,
        signal,
        headers: {
          ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      });
    } catch (e) {
      if (signal?.aborted) throw e;
      throw new ApiError(OFFLINE, 0);
    }
  };

  let token = auth ? await getAccessToken() : null;
  let res = auth && !token ? null : await send(token);

  if (auth && res?.status === 401) {
    token = await refresh(token);
    res = token ? await send(token) : null;
  }
  if (!res) {
    responseCache.clear();
    signedOutListeners.forEach((fn) => fn());
    throw new ApiError("Your session has ended. Log in again to continue.", 401);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    // Form checks come back as a list such as ["name: Too short"]; the first one is the useful part.
    const first = Array.isArray(data.errors) && typeof data.errors[0] === "string" ? data.errors[0].replace(/^[\w.]+: /, "") : "";
    throw new ApiError(first || data.message || "Something went wrong. Try again.", res.status, data);
  }
  return data as T;
}

export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : "Something went wrong. Try again.";
