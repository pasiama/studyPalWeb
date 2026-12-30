"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api, responseCache } from "@/lib/app/client";
import type { Course } from "@/lib/app/notes";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

/** Each student studies one Ghanaian language. Asks once, and keeps a way to change it. */
export function LanguagePicker({ course, onChosen }: { course: Course; onChosen: () => void }) {
  const chosen = course.language?.slug;
  const [open, setOpen] = useState(!chosen);
  const { pending, error, send } = useSend();
  if (!open)
    return (
      <p className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
        You&apos;re reading the {course.language?.name} lessons.
        <Button variant="link" className="h-11 px-0 text-base font-semibold text-brand-ink" onClick={() => setOpen(true)}>Change language</Button>
      </p>
    );
  const choose = (language: string) =>
    send(() => api("/notes/language", { method: "PUT", body: { language } }), () => {
      for (const path of responseCache.keys()) if (path.startsWith("/notes")) responseCache.delete(path);
      onChosen();
    })();
  return (
    <section className={cn(cardClass, "max-w-3xl space-y-4")}>
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold">Which language do you study?</h2>
        <p className="text-muted-foreground">Choose the one you learn at school. You can change it later.</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {course.languages?.map((l) => (
          <li key={l.slug}>
            <Button variant="outline" disabled={pending} aria-pressed={l.slug === chosen} className="h-12 w-full justify-between rounded-xl px-4 text-base font-semibold" onClick={() => (l.slug === chosen ? setOpen(false) : choose(l.slug))}>
              {l.name}{l.slug === chosen && <Check className="size-5" aria-hidden />}
            </Button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </section>
  );
}
