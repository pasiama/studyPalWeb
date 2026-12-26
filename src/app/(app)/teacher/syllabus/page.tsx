"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Async, PageHeader, Tabs, cardClass, rowLinkClass } from "@/components/app/page";
import { CLASSES, classFrom, type SyllabusSubject } from "@/lib/app/syllabus";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function SyllabusPage() {
  const cls = classFrom(useSearchParams().get("class"));
  const subjects = useApi<SyllabusSubject[]>("/syllabus");
  return (
    <div className="space-y-6">
      <PageHeader title="Syllabus">The NaCCA curriculum for Basic 7 to 9 (JHS 1 to 3). Choose your class, then a subject.</PageHeader>
      <Tabs label="Class" items={CLASSES.map((c) => ({ label: `Basic ${c}`, href: `/teacher/syllabus?class=${c}`, current: c === cls }))} />
      <Async of={subjects} rows={5}>
        {(all) => (
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {all.map((s) => {
              const info = s.classes.find((c) => c.number === cls);
              return (
                <li key={s.slug}>
                  <Link href={`/teacher/syllabus/${s.slug}?class=${cls}`} className={cn(cardClass, rowLinkClass, "group flex h-full flex-col overflow-hidden p-0")}>
                    <span className="block aspect-2/1 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element -- already small and sized for these cards */}
                      <img src={`/syllabus/${s.slug}.webp`} alt="" width={720} height={360} className="size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
                    </span>
                    <span className="flex grow flex-col justify-between gap-1 p-3 sm:p-5">
                      <span className="font-display leading-snug font-semibold sm:text-lg">{s.name}</span>
                      {info && <span className="text-sm text-muted-foreground">{info.strands} strands<span className="max-sm:hidden">, {info.indicators} indicators</span></span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Async>
    </div>
  );
}
