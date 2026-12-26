"use client";

import { FileText } from "lucide-react";
import { useParams } from "next/navigation";
import { ActionLink, Async, Empty, PageHeader, cardClass } from "@/components/app/page";
import { plural } from "@/lib/app/format";
import type { Submission } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Paper = {
  id: string;
  year: number | null;
  title: string;
  totalMarks: number | null;
  questions: number;
  status: "Completed" | "Available";
  score: number | null;
  grade: string | null;
};

export default function SubjectPage() {
  const subject = decodeURIComponent(useParams<{ subject: string }>().subject);
  const papers = useApi<Paper[]>(`/tests/years/${encodeURIComponent(subject)}`);
  const { data: results } = useApi<Submission[]>("/tests/all-submissions");

  return (
    <div className="space-y-6">
      <PageHeader title={subject} back={{ href: "/student/practice", label: "All subjects" }} />
      <Async of={papers}>
        {(all) => {
          const list = all.filter((p) => p.questions > 0);
          if (!list.length) return <Empty icon={FileText} title={`No ${subject} papers yet`}>Check back soon, or practise another subject.</Empty>;
          return (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {list.map((p) => {
                // Newest first, so this is the latest attempt.
                const last = results?.find((r) => r.testId === p.id);
                return (
                  <li key={p.id} className={cn(cardClass, "flex flex-wrap items-center gap-x-6 gap-y-3 rounded-none border-0")}>
                    <span className="w-14 font-display text-xl font-bold tabular-nums">{p.year ?? "Quiz"}</span>
                    <div className="min-w-48 flex-1">
                      <p className="font-medium">{p.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {plural(p.questions, "question")}
                        {last && `. Last score ${last.score ?? 0} out of ${last.maxScore}, grade ${last.grade}`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {last && (
                        <ActionLink href={`/student/progress/results/${last.id}`} variant="outline">
                          See result
                        </ActionLink>
                      )}
                      <ActionLink href={`/student/test/${p.id}`} variant={last ? "outline" : "default"}>
                        {last ? "Try again" : "Start"}
                      </ActionLink>
                    </div>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </Async>
    </div>
  );
}
