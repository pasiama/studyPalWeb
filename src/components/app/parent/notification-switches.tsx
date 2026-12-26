"use client";

import { useRef, useState } from "react";
import { Notice } from "@/components/app/form";
import { Section, cardClass } from "@/components/app/page";
import { api, errorMessage } from "@/lib/app/client";
import type { NotificationPrefs } from "@/lib/app/types";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const SWITCHES: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
  { key: "sms", label: "SMS Notifications", hint: "A text when your child finishes a test" },
  { key: "teacherMessages", label: "Teacher Messages", hint: "An email when a teacher writes to you. Messages always reach your inbox here." },
  { key: "aiReports", label: "Weekly Reports", hint: "A report on each child, written every Sunday" },
  { key: "email", label: "Email Reports", hint: "Each weekly report sent to your email too" },
];

/** What a parent is sent. Each switch saves as soon as it's changed. */
export function NotificationSwitches() {
  const profile = useApi<{ notifications: NotificationPrefs }>("/parent/profile");
  const [changed, setChanged] = useState<Partial<NotificationPrefs>>({});
  const [error, setError] = useState("");
  // One save at a time, so quick changes are kept in the order they were made.
  const saving = useRef(Promise.resolve());
  const saved = profile.data?.notifications;
  const prefs = saved && { ...saved, ...changed };

  const change = (key: keyof NotificationPrefs, on: boolean) => {
    setError("");
    setChanged((c) => ({ ...c, [key]: on }));
    saving.current = saving.current
      .then(() => api("/parent/notifications", { method: "PUT", body: { [key]: on } }))
      .then(profile.reload, (e) => {
        setChanged((c) => ({ ...c, [key]: !on }));
        setError(errorMessage(e));
      });
  };

  return (
    <Section title="Notifications">
      <div aria-live="polite">{(error || profile.error) && <Notice>{error || profile.error}</Notice>}</div>
      {prefs && (
        <div className={cn(cardClass, "divide-y py-1")}>
          {SWITCHES.map(({ key, label, hint }) => {
            // Without weekly reports there is nothing to email.
            const off = key === "email" && !prefs.aiReports;
            return (
              <label key={key} className={cn("flex min-h-11 items-center justify-between gap-6 py-4", off ? "opacity-60" : "cursor-pointer")}>
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="block text-sm text-muted-foreground">{off ? "Turn on Weekly Reports to get them by email" : hint}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={prefs[key] && !off}
                  disabled={off}
                  onChange={(e) => change(key, e.target.checked)}
                  className="relative h-7 w-12 shrink-0 cursor-[inherit] appearance-none rounded-full bg-input ring-1 ring-foreground/40 transition-colors before:absolute before:top-1 before:left-1 before:size-5 before:rounded-full before:bg-foreground/60 before:transition-transform checked:bg-primary checked:ring-primary checked:before:translate-x-5 checked:before:bg-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:before:transition-none"
                />
              </label>
            );
          })}
        </div>
      )}
      <p className="text-sm text-muted-foreground">Sign-in codes and invitations are always sent.</p>
    </Section>
  );
}
