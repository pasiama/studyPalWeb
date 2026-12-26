"use client";

import { BarChart3, ChevronRight, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Notice } from "@/components/app/form";
import { ActionLink, Empty, Meter, Section, cardClass, rowLinkClass } from "@/components/app/page";
import { ALL_TIME, KeepAsync, PeriodSelect, useKept } from "@/components/app/period";
import { Avatar } from "@/components/app/picture";
import { ScoreTrend } from "@/components/app/score-trend";
import { Stats } from "@/components/app/stats";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { parseJson, plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Overview = {
  studentCount: number;
  activeStudents: number;
  totalAssessments: number;
  avgScore: number;
  completionRate: number;
  years: number[];
  subjects: { name: string; avg: number; papers: number }[];
  studentRankings: { id: string; name: string; avg: number; submissions: number; markedCount: number; avatar: string | null }[];
};
type Chart = { studentId: string; dataPoints: { date: string; score: number; testTitle: string }[] }[];
type Topic = { topic: string; subject: string; totalAttempts: number; passCount: number; failCount: number; studentsFailedCount: number };
type Insight = { id: string; classroomId: string | null; content: string; recommendations: string | null; createdAt: string };

/** Below this average a student is listed as needing attention, as on the phone app. */
const PASS = 50;

/** How a class is doing on the quizzes set for it. */
export function ClassResults({ classId }: { classId: string }) {
  const [period, setPeriod] = useState(ALL_TIME);
  const base = `/classrooms/${classId}/analytics`;
  const overview = useApi<Overview>(`${base}/overview?${period}`);
  const chart = useKept(useApi<Chart>(`${base}/students-chart?${period}`));
  const topics = useKept(useApi<Topic[]>(`${base}/topics?${period}`));
  return (
    <KeepAsync of={overview} rows={4}>
      {(o) => {
        if (!o.studentCount) return <Empty icon={BarChart3} title="No results yet" action={<ActionLink href={`/teacher/classrooms/${classId}?tab=students`}>Add students</ActionLink>}>Results show up once students join and take a quiz.</Empty>;
        if (!o.totalAssessments) return <Empty icon={BarChart3} title="No results yet" action={<ActionLink href={`/teacher/classrooms/${classId}?tab=quizzes`}>Set a quiz</ActionLink>}>Set this class a quiz to see how they do.</Empty>;
        const marked = o.studentRankings.filter((s) => s.markedCount > 0);
        const waiting = o.studentRankings.filter((s) => !s.markedCount);
        const struggling = marked.filter((s) => s.avg < PASS).reverse();
        return (
          <div className="space-y-8">
            <PeriodSelect years={o.years} value={period} onChange={setPeriod} />
            {!o.activeStudents && (
              <p className={cardClass}>{o.years.length ? "Nothing was handed in during this time. Choose All time to see earlier work." : "Nobody has handed in a quiz yet."}</p>
            )}
            <Stats
              items={[
                { label: "Class average", value: marked.length ? `${o.avgScore}%` : "No scores yet" },
                { label: "Quizzes handed in", value: `${o.completionRate}%` },
                { label: "Took a quiz", value: `${o.activeStudents} of ${o.studentCount}` },
                { label: "Quizzes set", value: String(o.totalAssessments) },
              ]}
            />
            {struggling.length > 0 && (
              <Section title="Needs attention">
                <div className={cn(cardClass, "space-y-3")}>
                  <p>{struggling.length === 1 ? "One student is" : `${struggling.length} students are`} averaging below {PASS}%.</p>
                  <ul className="flex flex-wrap gap-2">
                    {struggling.map((s) => (
                      <li key={s.id}>
                        <Link href={`/teacher/students/${s.id}?class=${classId}`} className={cn(rowLinkClass, "flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium")}>
                          {s.name} <span className="text-muted-foreground tabular-nums">{s.avg}%</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </Section>
            )}
            {chart.shown && <ClassTrend chart={chart.shown} />}
            {o.subjects.length > 1 && (
              <Section title="Subjects">
                <ul className={cn(cardClass, "space-y-5")}>
                  {o.subjects.map((s) => (
                    <li key={s.name} className="space-y-2">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-sm tabular-nums">{s.avg}%, {plural(s.papers, "paper")}</span>
                      </div>
                      <Meter value={s.avg} label={`${s.name} average`} />
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <Section title="Students">
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {[...marked, ...waiting].map((s) => (
                  <li key={s.id}>
                    <Link href={`/teacher/students/${s.id}?class=${classId}`} className="flex items-center gap-3 p-4 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5">
                      <Avatar name={s.name} src={s.avatar} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{s.name}</span>
                        <span className="block text-sm text-muted-foreground">{s.submissions ? `${plural(s.submissions, "paper")} handed in` : "Nothing handed in"}</span>
                      </span>
                      {s.markedCount > 0 ? (
                        <span className="flex items-center gap-3">
                          <Meter value={s.avg} label={`${s.name}'s average`} className="hidden w-28 sm:block" />
                          <span className="w-12 text-right font-display font-semibold tabular-nums">{s.avg}%</span>
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">{s.submissions ? "Being marked" : "No score"}</span>
                      )}
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
            {!!topics.shown?.length && <Topics topics={topics.shown} />}
            <ClassInsights classId={classId} ready={marked.length > 0} />
          </div>
        );
      }}
    </KeepAsync>
  );
}

/** The class average on each quiz, in the order the class first sat them. */
function ClassTrend({ chart }: { chart: Chart }) {
  const tests = new Map<string, { scores: number[]; first: string }>();
  for (const p of chart.flatMap((s) => s.dataPoints)) {
    const t = tests.get(p.testTitle);
    if (!t) tests.set(p.testTitle, { scores: [p.score], first: p.date });
    else {
      t.scores.push(p.score);
      if (p.date < t.first) t.first = p.date;
    }
  }
  if (tests.size < 2) return null;
  const points = [...tests]
    .sort(([, a], [, b]) => a.first.localeCompare(b.first))
    .map(([title, t]) => ({ key: title, title, date: shortDate(t.first), score: Math.round(t.scores.reduce((a, b) => a + b, 0) / t.scores.length) }));
  return (
    <Section title="Class average on each quiz">
      <div className={cardClass}><ScoreTrend tests={points} /></div>
    </Section>
  );
}

function Topics({ topics }: { topics: Topic[] }) {
  // Answers still to be marked are neither right nor wrong, so they're left out.
  const rows = topics
    .map((t) => ({ ...t, marked: t.passCount + t.failCount }))
    .filter((t) => t.marked)
    .map((t) => ({ ...t, right: Math.round((t.passCount / t.marked) * 100) }))
    .sort((a, b) => a.right - b.right)
    .slice(0, 10);
  if (!rows.length) return null;
  const several = new Set(rows.map((t) => t.subject)).size > 1;
  return (
    <Section title="Topics, weakest first">
      <ul className={cn(cardClass, "space-y-5")}>
        {rows.map((t) => (
          <li key={`${t.subject}-${t.topic}`} className="space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <span className="min-w-0"><span className="font-medium">{t.topic}</span>{several && <span className="text-sm text-muted-foreground"> {t.subject}</span>}</span>
              <span className="shrink-0 text-sm tabular-nums">{t.right}% correct</span>
            </div>
            <Meter value={t.right} label={`${t.topic}, answers correct`} />
            <p className="text-sm text-muted-foreground">
              {plural(t.marked, "answer")}. {t.studentsFailedCount ? `${plural(t.studentsFailedCount, "student")} got at least one wrong` : "Nobody got one wrong"}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ClassInsights({ classId, ready }: { classId: string; ready: boolean }) {
  const insights = useApi<Insight[]>("/gov/insights/list");
  const [round, setRound] = useState(0);
  const latest = insights.data?.filter((i) => i.classroomId === classId).slice(0, 3) ?? [];
  if (!ready && !latest.length) return null;
  return (
    <Section title="Teaching suggestions">
      <p className="text-muted-foreground">Written by AI from this class&apos;s results. Check them against what you know of your students.</p>
      {latest.map((i) => (
        <div key={i.id} className={cn(cardClass, "space-y-3")}>
          <p className="text-sm text-muted-foreground">{shortDate(i.createdAt)}</p>
          <p className="break-words whitespace-pre-line">{i.content}</p>
          <ul className="list-disc space-y-1 pl-5">
            {parseJson<unknown[]>(i.recommendations, []).map((r, n) => <li key={n}>{typeof r === "string" ? r : JSON.stringify(r)}</li>)}
          </ul>
        </div>
      ))}
      {ready && <GenerateInsights key={round} classId={classId} again={latest.length > 0} onDone={() => { insights.reload(); setRound(round + 1); }} />}
    </Section>
  );
}

function GenerateInsights({ classId, again, onDone }: { classId: string; again: boolean; onDone: () => void }) {
  const { pending, error, send } = useSend();
  return (
    <div className="space-y-3">
      {error && <Notice>{error}</Notice>}
      <Button
        variant="outline"
        className="h-11 rounded-xl px-5"
        disabled={pending}
        onClick={() => void send(() => api("/gov/insights/generate", { method: "POST", body: { classroomId: classId } }), onDone)()}
      >
        {pending && <LoaderCircle className="animate-spin" aria-hidden />}
        {pending ? "Reading the results" : again ? "Write new suggestions" : "Write suggestions"}
      </Button>
    </div>
  );
}
