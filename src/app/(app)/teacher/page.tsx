"use client";

import { ChevronRight, ClipboardCheck, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { ActionLink, Async, Empty, PageHeader, Section, rowLinkClass } from "@/components/app/page";
import { Avatar } from "@/components/app/picture";
import { Stats, firstName } from "@/components/app/stats";
import { ClassCards } from "@/components/app/teacher/class-cards";
import { ConnectStudent } from "@/components/app/teacher/connect";
import { Button } from "@/components/ui/button";
import { ago, plural } from "@/lib/app/format";
import type { ClassSummary } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Dashboard = {
  stats: { totalStudents: number; averageScore: string | number; activeClassrooms: number; pendingReviews: number; improvementRate: number | null };
  classrooms: ClassSummary[];
  activityFeed: {
    id: string;
    type: "test_submission" | "student_linked";
    title: string;
    description: string;
    time: string;
    status: string;
    avatar: string | null;
    studentData?: { id: string };
  }[];
};

export default function TeacherHome() {
  const { user } = useAuth();
  const dashboard = useApi<Dashboard>("/teacher/dashboard-stats");
  const [connect, setConnect] = useState<"invite" | "code" | null>(null);
  const [done, setDone] = useState("");
  if (!user) return null;
  return (
    <div className="space-y-8">
      <PageHeader
        title={`Hello, ${firstName(user.name)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <ActionLink href="/teacher/quizzes/new">Create a quiz</ActionLink>
            <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setConnect("invite")}>Invite a student</Button>
            <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setConnect("code")}>Enter a code</Button>
          </div>
        }
      />
      {done && <Notice tone="success">{done}</Notice>}
      <Async of={dashboard} rows={4}>
        {({ stats, classrooms, activityFeed }) => (
          <>
            {stats.pendingReviews > 0 && (
              <Link href="/teacher/quizzes?show=marking" className={cn(rowLinkClass, "flex items-center gap-3 rounded-2xl bg-primary p-5 text-primary-foreground")}>
                <ClipboardCheck className="size-6 shrink-0" aria-hidden />
                <span className="flex-1 font-semibold">{plural(stats.pendingReviews, "paper")} waiting for you to mark</span>
                <ChevronRight className="size-5 shrink-0" aria-hidden />
              </Link>
            )}
            {classrooms.length ? (
              <>
                <Stats
                  items={[
                    { label: "Students", value: String(stats.totalStudents) },
                    { label: "Classes", value: String(stats.activeClassrooms) },
                    { label: "Average score", value: Number(stats.averageScore) ? `${Math.round(Number(stats.averageScore))}%` : "No scores yet" },
                    {
                      label: "Last 30 days",
                      value: stats.improvementRate === null ? "Too few tests to compare" : stats.improvementRate === 0 ? "No change" : `${stats.improvementRate > 0 ? "Up" : "Down"} ${plural(Math.abs(Math.round(stats.improvementRate * 10) / 10), "point")}`,
                    },
                  ]}
                />
                <Section title="Your classes" action={<Link href="/teacher/classrooms" className="rounded-sm text-sm font-semibold text-brand-ink underline underline-offset-4">All classes</Link>}>
                  <ClassCards classes={classrooms.slice(0, 6)} />
                </Section>
              </>
            ) : (
              <Empty icon={Users} title="Create your first class" action={<ActionLink href="/teacher/classrooms/new">Create a class</ActionLink>}>
                Students join with a code. Then you can set quizzes, share notes and follow how they do.
              </Empty>
            )}
            {activityFeed.length > 0 && (
              <Section title="Latest activity">
                <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                  {activityFeed.map((a) => {
                    const row = (
                      <>
                        <Avatar name={a.title} src={a.avatar} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{a.title}</span>
                          <span className="block text-sm text-muted-foreground">
                            {a.type === "student_linked" ? "Linked to you" : a.description}
                            {a.status === "warning" && ". Needs marking"}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm text-muted-foreground">{ago(a.time)}</span>
                      </>
                    );
                    const href = a.studentData ? `/teacher/students/${a.studentData.id}` : `/teacher/results/${a.id}`;
                    return (
                      <li key={a.id}>
                        <Link href={href} className="flex items-center gap-3 p-4 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5">{row}</Link>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}
          </>
        )}
      </Async>
      <ConnectStudent
        mode={connect}
        onClose={() => setConnect(null)}
        onDone={(message) => {
          setConnect(null);
          setDone(message);
          dashboard.reload();
        }}
      />
    </div>
  );
}
