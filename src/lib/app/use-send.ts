"use client";

import { useState } from "react";
import { errorMessage } from "./client";

/** Pending and error state for a form that sends one request. */
export function useSend() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const send = (request: () => Promise<unknown>, onDone: () => void) => async (e?: React.FormEvent) => {
    e?.preventDefault();
    setPending(true);
    setError("");
    try {
      await request();
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };
  return { pending, error, send };
}
