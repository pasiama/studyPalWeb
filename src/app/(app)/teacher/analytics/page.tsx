"use client";

import { BarChart3 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { ActionLink, Async, Empty, PageHeader, selectClass } from "@/components/app/page";
import { ClassResults } from "@/components/app/teacher/class-results";
import type { ClassSummary } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";

export default function AnalyticsPage() {
  const router = useRouter();
  const wanted = useSearchParams().get("class");
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  return (
    <div className="space-y-6">
      <PageHeader title="Analytics">How each class is doing on the quizzes you set.</PageHeader>
      <Async of={classes}>
        {(all) => {
          if (!all.length) return <Empty icon={BarChart3} title="No classes yet" action={<ActionLink href="/teacher/classrooms/new">Create a class</ActionLink>}>Results show up here once a class takes a quiz.</Empty>;
          const current = all.find((c) => c.id === wanted) ?? all.find((c) => c.studentCount > 0) ?? all[0];
          return (
            <div className="space-y-6">
              <select aria-label="Class" className={selectClass} value={current.id} onChange={(e) => router.replace(`/teacher/analytics?class=${e.target.value}`, { scroll: false })}>
                {all.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ClassResults key={current.id} classId={current.id} />
            </div>
          );
        }}
      </Async>
    </div>
  );
}
