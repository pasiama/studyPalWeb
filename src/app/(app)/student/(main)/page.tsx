"use client";

import { ChevronRight, PencilLine } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { ActionLink, PageHeader, Section, cardClass, rowLinkClass } from "@/components/app/page";
import { Stats, firstName } from "@/components/app/stats";
import { ResultList } from "@/components/app/student/result-list";
import { type SetResult, SetResults } from "@/components/app/student/set-results";
import { TopicList } from "@/components/app/student/topic-list";
import { openAttempts } from "@/lib/app/exam-attempt";
import { plural } from "@/lib/app/format";
import { type Analytics, type ClassroomSummary, type Submission, focusTopics } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const known = (v?: string) => (v && v !== "N/A" && v !== "Unknown" ? v : null);
const more = (href: string, label: string) => (
  <Link href={href} className="rounded-sm text-sm font-semibold text-brand-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring">
    {label}
  </Link>
);

export default function StudentHome() {
  const { user } = useAuth();
  const { data: results } = useApi<Submission[]>("/tests/all-submissions");
  const { data: sets } = useApi<SetResult[]>("/tests/set-results");
  const { data: analytics } = useApi<Analytics>("/library/analytics");
  const { data: classes } = useApi<ClassroomSummary[]>("/classrooms/list");
  const [unfinished] = useState(() => (user ? openAttempts(user.id) : []));
  if (!user) return null;

  const taken = results?.length ?? user.totalTests ?? 0;
  const focus = analytics ? focusTopics(analytics).slice(0, 3) : [];

  return (
    <div className="space-y-9">
      <PageHeader title={`Hello, ${firstName(user.name)}`} action={taken > 0 && <ActionLink href="/student/past-questions">Take a test</ActionLink>}>
        {taken > 0 ? "Here's how your practice is going." : "Take your first test to see where you stand."}
      </PageHeader>

      {unfinished.map((a) => (
        <Link key={a.testId} href={`/student/test/${a.testId}`} className={cn(rowLinkClass, "flex items-center justify-between gap-4 rounded-2xl bg-primary p-5 text-primary-foreground hover:bg-primary/85")}>
          <span>
            <span className="block font-display text-lg font-semibold">{a.title}</span>
            <span className="text-sm">You haven&apos;t handed this in. {plural(Object.keys({ ...a.answers, ...a.drawings }).length, "answer")} saved.</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 font-semibold">Continue <ChevronRight className="size-5" aria-hidden /></span>
        </Link>
      ))}

      {taken > 0 ? (
        <Stats
          items={[
            { label: "Tests taken", value: String(taken) },
            { label: "Average score", value: `${user.avgScore ?? 0}%` },
            { label: "Strongest subject", value: known(user.bestSubject) ?? "Not known yet" },
            { label: "Needs work", value: (user.weakestSubject !== user.bestSubject && known(user.weakestSubject)) || "Not known yet" },
          ]}
        />
      ) : (
        <div className={cn(cardClass, "flex flex-wrap items-center justify-between gap-5 p-6")}>
          <div className="flex items-start gap-4">
            <PencilLine className="mt-1 size-6 shrink-0 text-brand-ink" aria-hidden />
            <p className="max-w-md">Choose a subject and a past paper. You&apos;ll get your score, the right answers and the topics to work on.</p>
          </div>
          <ActionLink href="/student/past-questions">Choose a paper</ActionLink>
        </div>
      )}

      {!!sets?.length && (
        <Section title="Your practice sets" action={more("/student/practice", "All sets")}>
          <SetResults sets={sets.slice(0, 6)} />
        </Section>
      )}

      {focus.length > 0 && (
        <Section title="Work on these next" action={more("/student/progress?tab=topics", "All topics")}>
          <TopicList topics={focus} showSubject />
        </Section>
      )}

      {classes && (
        <Section title="Your classes" action={classes.length > 0 && more("/student/classrooms", "All classes")}>
          {classes.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {classes.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link href={`/student/classrooms/${c.id}`} className={cn(cardClass, rowLinkClass, "block h-full")}>
                    <span className="block font-display font-semibold">{c.name}</span>
                    <span className="text-sm text-muted-foreground">{c.subject}, {c.teacher.name ?? "your teacher"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">You&apos;re not in a class yet. {more("/student/classrooms", "Join one with a code")}</p>
          )}
        </Section>
      )}

      {!!results?.length && (
        <Section title="Latest results" action={more("/student/progress", "All results")}>
          <ResultList results={results.slice(0, 3)} />
        </Section>
      )}
    </div>
  );
}
