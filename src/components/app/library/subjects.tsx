"use client";

import { BookOpen, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Async, Empty, SearchField, cardClass, rowLinkClass } from "@/components/app/page";
import type { Area } from "@/lib/app/routes";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

/** The curriculum's subjects, each leading to its topics and notes. */
export function Subjects({ area }: { area: Area }) {
  const subjects = useApi<{ id: string; name: string }[]>("/curriculum/subjects");
  const [search, setSearch] = useState("");
  return (
    <Async of={subjects} rows={5}>
      {(all) => {
        const shown = all.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()));
        return (
          <div className="space-y-5">
            <SearchField label="Search subjects" value={search} onChange={(e) => setSearch(e.target.value)} />
            {shown.length ? (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((s) => (
                  <li key={s.id}>
                    <Link href={`/${area}/library/subjects/${s.id}`} className={cn(cardClass, rowLinkClass, "flex items-center justify-between gap-3")}>
                      <span className="font-display text-lg font-semibold">{s.name}</span>
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={BookOpen} title={all.length ? "No subjects match" : "No lesson notes yet"} />
            )}
          </div>
        );
      }}
    </Async>
  );
}
