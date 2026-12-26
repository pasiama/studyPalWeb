"use client";

import { Trophy } from "lucide-react";
import { useState } from "react";
import { Choices } from "@/components/app/form";
import { Async, Empty, PageHeader } from "@/components/app/page";
import { useAuth } from "@/components/app/auth-provider";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Ranking = { id: string; rank: number; score: number; trend: string; period: string; schoolId: string; school: { name: string; location?: string | null } };
const SUBJECTS = { Overall: "OVERALL", Mathematics: "Mathematics", Science: "Science", English: "English", ICT: "ICT", "Social Studies": "Social Studies" } as const;
const TREND: Record<string, string> = { IMPROVING: "Going up", DECLINING: "Going down" };
const period = (p: string) => p.split("_").map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");

export default function RankingsPage() {
  const { user } = useAuth();
  const [subject, setSubject] = useState<keyof typeof SUBJECTS>("Overall");
  const rankings = useApi<Ranking[]>(`/ecosystem/rankings?subject=${encodeURIComponent(SUBJECTS[subject])}`);
  return (
    <div className="space-y-6">
      <PageHeader title="School rankings">The top 20 schools on StudyPal.</PageHeader>
      <Choices label="Subject" options={Object.keys(SUBJECTS) as (keyof typeof SUBJECTS)[]} value={subject} onToggle={setSubject} />
      <Async of={rankings}>
        {(all) =>
          all.length ? (
            <div className="max-w-3xl space-y-3">
              <p className="text-sm text-muted-foreground">{period(all[0].period)}</p>
              <ol className="divide-y overflow-hidden rounded-2xl border bg-card">
                {all.map((r) => (
                  <li key={r.id} className={cn("flex items-center gap-4 p-4 sm:px-5", r.schoolId === user?.schoolId && "bg-primary/10")}>
                    <span className="w-8 shrink-0 text-center font-display text-xl font-bold tabular-nums">{r.rank}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{r.school.name}{r.schoolId === user?.schoolId && " (your school)"}</span>
                      <span className="block text-sm text-muted-foreground">{[r.school.location, TREND[r.trend]].filter(Boolean).join(", ")}</span>
                    </span>
                    <span className="font-display font-semibold tabular-nums">{Math.round(r.score)}%</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <Empty icon={Trophy} title={subject === "Overall" ? "No rankings yet" : `No ${subject} rankings yet`}>Schools are listed here once rankings are published.</Empty>
          )
        }
      </Async>
    </div>
  );
}
