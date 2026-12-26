"use client";

import Link from "next/link";
import { Async, PageHeader, cardClass } from "@/components/app/page";
import type { SyllabusSubject } from "@/lib/app/syllabus";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function SyllabusPage() {
  const subjects = useApi<SyllabusSubject[]>("/syllabus");
  return (
    <div className="space-y-6">
      <PageHeader title="Syllabus">The NaCCA curriculum for Basic 7 to 9 (JHS 1 to 3). Pick a subject and class to see what to teach.</PageHeader>
      <Async of={subjects} rows={5}>
        {(all) => (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {all.map((s) => (
              <li key={s.slug} className={cn(cardClass, "flex flex-col justify-between gap-4")}>
                <h2 className="font-display text-lg font-semibold">{s.name}</h2>
                <div className="grid grid-cols-3 gap-2">
                  {s.classes.map((c) => (
                    <Link
                      key={c.number}
                      href={`/teacher/syllabus/${s.slug}?class=${c.number}`}
                      aria-label={`${s.name}, ${c.name}`}
                      className="flex min-h-11 items-center justify-center rounded-xl border text-sm font-medium transition-colors hover:border-foreground/30 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  );
}
