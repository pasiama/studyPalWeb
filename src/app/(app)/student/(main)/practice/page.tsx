"use client";

import { ChevronRight, PencilLine } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Choices } from "@/components/app/form";
import { Async, Empty, PageHeader, SearchField, cardClass, rowLinkClass } from "@/components/app/page";
import { plural } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Subject = { name: string; questions: number; totalTests: number; category: string };
const CATEGORIES = ["All", "Science", "Languages", "Social", "Academic"] as const;

export default function PracticePage() {
  const subjects = useApi<Subject[]>("/tests/subjects");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");

  return (
    <div className="space-y-6">
      <PageHeader title="Practice">Pick a subject, then a paper. Each test is timed like the real exam.</PageHeader>
      <Async of={subjects} rows={5}>
        {(all) => {
          const shown = all
            .filter((s) => s.questions > 0 && (category === "All" || s.category === category))
            .filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
            .sort((a, b) => a.name.localeCompare(b.name));
          return (
            <>
              <SearchField label="Search subjects" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Choices label="Subject area" options={CATEGORIES} value={category} onToggle={setCategory} />
              {shown.length ? (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((s) => (
                    <li key={s.name}>
                      <Link
                        href={`/student/practice/${encodeURIComponent(s.name)}`}
                        className={cn(cardClass, rowLinkClass, "flex h-full items-center justify-between gap-3")}
                      >
                        <span>
                          <span className="block font-display text-lg font-semibold">{s.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {plural(s.totalTests, "paper")}, {plural(s.questions, "question")}
                          </span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty icon={PencilLine} title={all.length ? "No subjects match" : "No papers yet"}>
                  {all.length ? "Try a different word, or choose All." : "Past papers will appear here once they're added."}
                </Empty>
              )}
            </>
          );
        }}
      </Async>
    </div>
  );
}
