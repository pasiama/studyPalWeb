"use client";

import { LoaderCircle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { type Area, areaFor, destinationFor, needsSetup } from "@/lib/app/routes";
import type { User } from "@/lib/app/types";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth-provider";

function CenteredScreen({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">{children}</div>;
}

/**
 * Renders children only for the right person, and moves everyone else to where they belong.
 * This keeps the interface tidy; the backend is what protects the data.
 */
export function Guard({ area, children }: { area: Area | "setup"; children: (user: User) => React.ReactNode }) {
  const { status, user, reload } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const allowed = !!user && (area === "setup" ? needsSetup(user) : areaFor(user) === area && !needsSetup(user));

  useEffect(() => {
    if (status === "signed-out") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (user && !allowed) router.replace(destinationFor(user));
  }, [status, user, allowed, router, pathname]);

  if (status === "unreachable") {
    return (
      <CenteredScreen>
        <h1 className="font-display text-2xl font-bold">Can&apos;t reach StudyPal</h1>
        <p className="max-w-sm text-muted-foreground">You&apos;re still logged in. Check your internet connection, then try again.</p>
        <Button className="h-11 rounded-xl px-6" onClick={() => void reload()}>
          Try again
        </Button>
      </CenteredScreen>
    );
  }
  if (!user || !allowed) {
    return (
      <CenteredScreen>
        <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden />
        <span className="sr-only" role="status">
          Loading
        </span>
      </CenteredScreen>
    );
  }
  return children(user);
}
