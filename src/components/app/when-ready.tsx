"use client";

import { LoaderCircle } from "lucide-react";
import { useAuth } from "./auth-provider";

/**
 * Holds the login forms back until the page is interactive and we know who is signed in.
 * Without this, taps and typing on a slow connection are lost before React takes over.
 */
export function WhenReady({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  if (status !== "loading") return children;
  return (
    <div className="flex justify-center" role="status">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  );
}
