"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, getAccessToken, onSignedOut, setAccessToken } from "@/lib/app/client";
import type { AuthResult, User } from "@/lib/app/types";

type Status = "loading" | "signed-in" | "signed-out" | "unreachable";

type AuthContextValue = {
  status: Status;
  user: User | null;
  signIn: (result: AuthResult["data"]) => Promise<void>;
  signOut: () => Promise<void>;
  /** Re-reads the profile from the backend. */
  reload: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const CHANNEL = "studypal-session";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [{ status, user }, setState] = useState<{ status: Status; user: User | null }>({
    status: "loading",
    user: null,
  });
  const channel = useRef<BroadcastChannel | null>(null);

  const reload = useCallback(async () => {
    try {
      if (!(await getAccessToken())) {
        setState({ status: "signed-out", user: null });
        return null;
      }
      const { data } = await api<{ data: User }>("/auth/me");
      setState({ status: "signed-in", user: data });
      return data;
    } catch {
      // Keep whoever is already on screen; only a first load shows the error state.
      setState((s) => (s.status === "loading" ? { status: "unreachable", user: null } : s));
      return null;
    }
  }, []);

  useEffect(() => {
    const bc = new BroadcastChannel(CHANNEL);
    channel.current = bc;
    // Another tab signed in or out, possibly as someone else: start from the cookies again.
    bc.onmessage = () => {
      setAccessToken(null);
      setState({ status: "loading", user: null });
      void reload();
    };
    const off = onSignedOut(() => setState({ status: "signed-out", user: null }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request resolves
    void reload();
    return () => {
      off();
      bc.close();
    };
  }, [reload]);

  const signIn = useCallback(async ({ accessToken, refreshToken, user }: AuthResult["data"]) => {
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, refreshToken }),
    });
    if (!res.ok) throw new Error("Could not start the session");
    setAccessToken(accessToken);
    setState({ status: "signed-in", user });
    channel.current?.postMessage("changed");
  }, []);

  const signOut = useCallback(async () => {
    const res = await fetch("/api/session", { method: "DELETE" });
    if (!res.ok) throw new Error("Could not log out");
    setAccessToken(null);
    setState({ status: "signed-out", user: null });
    channel.current?.postMessage("changed");
  }, []);

  const value = useMemo(
    () => ({ status, user, signIn, signOut, reload }),
    [status, user, signIn, signOut, reload],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
