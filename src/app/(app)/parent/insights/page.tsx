"use client";

import { ClipboardList, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Choices, Notice } from "@/components/app/form";
import { Async, Empty, Meter, PageHeader, Section, Tabs, cardClass } from "@/components/app/page";
import { NoChildren } from "@/components/app/parent/link-child";
import { ResultRows } from "@/components/app/result-rows";
import { ScoreTrend } from "@/components/app/score-trend";
import { Stats, firstName } from "@/components/app/stats";
import { ago, plural } from "@/lib/app/format";
import { type ChildAnalytics, childHref, classAndSchool } from "@/lib/app/parent";
import type { Child } from "@/lib/app/types";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const PERIODS = { "7 days": 7, "30 days": 30, "90 days": 90, "1 year": 365 } as const;
type Period = keyof typeof PERIODS;
const LABELS = Object.keys(PERIODS) as Period[];

export default function InsightsPage() {
  const { user } = useAuth();
  const wanted = useSearchParams().get("child");
  if (!user) return null;
  const children = user.studentLinks?.map((l) => l.student) ?? [];
  if (!children.length)
    return (
      <div className="space-y-8">
        <PageHeader title="Insights" />
        <NoChildren />
      </div>
    );

  const child = children.find((c) => c.id === wanted) ?? children[0];
  return (
    <div className="space-y-8">
      <PageHeader title={child.name ?? "Your child"}>{classAndSchool(child)}</PageHeader>
      {children.length > 1 && (
        <Tabs
          label="Choose a child"
          items={children.map((c) => ({ label: firstName(c.name) || "Your child", href: childHref(c.id), current: c.id === child.id }))}
        />
      )}
      <ChildInsights key={child.id} child={child} />
    </div>
  );
}

function ChildInsights({ child }: { child: Child }) {
  const router = useRouter();
  const days = Number(useSearchParams().get("days"));
  const period = LABELS.find((p) => PERIODS[p] === days) ?? "30 days";
  const query = useApi<ChildAnalytics>(`/auth/child/${child.id}/analytics?period=${PERIODS[period]}`);
  // Changing the period keeps the page in place while the new numbers load.
  const [last, setLast] = useState(query.data);
  if (query.data && query.data !== last) setLast(query.data);
  const name = firstName(child.name) || "Your child";

  return (
    <Async of={{ ...query, data: query.data ?? last }} rows={4} notFound="This child isn't linked to your account any more.">
      {(a) => {
        const { summary: s } = a;
        if (!s.totalTests)
          return <Empty icon={ClipboardList} title={`${name} hasn't taken a test yet`}>Scores, subjects and advice show up here after the first one.</Empty>;
        const strongest = a.subjects[0];
        const weakest = a.subjects.length > 1 ? a.subjects[a.subjects.length - 1] : null;
        return (
          <div className="space-y-9">
            {a.riskAlerts.map((r) => (
              <p key={r.subject} className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
                <span>{name}&apos;s {r.subject} score has dropped in each of the last few tests. It may be worth looking at together.</span>
              </p>
            ))}

            <Stats
              items={[
                { label: "Average score", value: `${s.avgScore}%` },
                { label: "Tests taken", value: s.totalTests >= 100 ? "100 or more" : String(s.totalTests) },
                { label: "Strongest subject", value: strongest.name },
                { label: "Needs work", value: weakest && weakest.avg < strongest.avg ? weakest.name : "Not known yet" },
              ]}
            />

            <Section title="Scores over time">
              <div className={cn(cardClass, "space-y-5")}>
                <Choices
                  label="Show the last"
                  options={LABELS}
                  value={period}
                  onToggle={(p) => router.replace(`${childHref(child.id)}&days=${PERIODS[p]}`, { scroll: false })}
                />
                {query.error && !query.data ? (
                  <Notice>{query.error}</Notice>
                ) : (
                  <div className={cn("space-y-4 transition-opacity", !query.data && "opacity-50")} aria-busy={!query.data}>
                    <p>{describePeriod(name, a, period)}</p>
                    {a.progressData.length > 0 && <ScoreTrend tests={a.progressData.map((p, i) => ({ key: String(i), ...p }))} />}
                  </div>
                )}
              </div>
            </Section>

            <div className="grid gap-9 lg:grid-cols-[3fr_2fr] lg:gap-8">
              <Section title="Subjects">
                <ul className={cn(cardClass, "space-y-5")}>
                  {a.subjects.map((x) => (
                    <li key={x.name} className="space-y-2">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-medium">{x.name}</span>
                        <span className="shrink-0 text-sm text-muted-foreground">
                          {plural(x.testCount, "test")}, <span className="font-semibold text-foreground tabular-nums">{x.avg}%</span>
                        </span>
                      </div>
                      <Meter value={x.avg} label={`${x.name}: average score`} />
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title={`How to help ${name}`}>
                <ul className="list-disc space-y-3 pl-5 marker:text-brand-ink">
                  {a.recommendations.map((r) => <li key={r}>{r}</li>)}
                </ul>
              </Section>
            </div>

            <div id="tests" className="scroll-mt-24">
              <Section title="Latest tests">
                <ResultRows
                  rows={a.recentTests.map((t) => ({
                    key: t.id,
                    href: `/parent/insights/results/${t.id}`,
                    title: t.title,
                    detail: `${t.subject}, ${ago(t.createdAt)}`,
                    score: t.percentage,
                  }))}
                />
              </Section>
            </div>
          </div>
        );
      }}
    </Async>
  );
}

function describePeriod(name: string, { learningHabits: h, trend }: ChildAnalytics, period: Period) {
  if (!h.testsTaken) return `${name} took no tests in the last ${period}.`;
  const did = `${name} took ${plural(h.testsTaken, "test")} on ${plural(h.practiceDays, "day")}.`;
  if (!trend) return did;
  return `${did} That's ${plural(Math.abs(trend), "point")} ${trend > 0 ? "higher" : "lower"} on average than the ${period} before.`;
}
