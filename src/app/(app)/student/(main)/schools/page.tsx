"use client";

import { School as SchoolIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Choices } from "@/components/app/form";
import { ActionLink, Async, Empty, PageHeader } from "@/components/app/page";
import { plural } from "@/lib/app/format";
import type { SchoolRow } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const LEVELS = ["All", "JHS", "SHS"] as const;

export default function SchoolsPage() {
  const { user } = useAuth();
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("All");
  const schools = useApi<SchoolRow[]>(`/schools/top-performing${level === "All" ? "" : `?level=${level}`}`);
  return (
    <div className="space-y-6">
      <PageHeader title="Schools" action={<ActionLink href="/student/schools/compare" variant="outline">Compare two schools</ActionLink>}>
        Ranked by the average score of their students on StudyPal.
      </PageHeader>
      <Choices label="Level" options={LEVELS} value={level} onToggle={setLevel} />
      <Async of={schools} rows={6}>
        {(all) =>
          all.length ? (
            <ol className="divide-y overflow-hidden rounded-2xl border bg-card">
              {all.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/student/schools/${s.id}`}
                    className="flex items-center gap-4 p-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5"
                  >
                    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full font-display font-bold tabular-nums", s.rank <= 3 ? "bg-primary text-primary-foreground" : "bg-muted")}>
                      {s.rank}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{s.name}{s.id === user?.schoolId && <span className="text-sm font-normal text-brand-ink"> (your school)</span>}</span>
                      <span className="block text-sm text-muted-foreground">
                        {[s.level, s.location, plural(s.studentCount, "student"), s.stronghold && `best at ${s.stronghold}`].filter(Boolean).join(", ")}
                      </span>
                    </span>
                    <span className="font-display text-lg font-semibold tabular-nums">{Math.round(s.avgScore)}%</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <Empty icon={SchoolIcon} title="No schools ranked yet">Schools appear once their students take tests.</Empty>
          )
        }
      </Async>
    </div>
  );
}
