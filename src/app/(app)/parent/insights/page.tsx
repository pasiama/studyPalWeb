"use client";

import { ClipboardList, Printer, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/app/auth-provider";
import { Empty, Meter, PageHeader, Section, Tabs, cardClass } from "@/components/app/page";
import { ALL_TIME, KeepAsync, PeriodSelect } from "@/components/app/period";
import { NoChildren } from "@/components/app/parent/link-child";
import { ResultRows } from "@/components/app/result-rows";
import { ScoreTrend } from "@/components/app/score-trend";
import { Stats, firstName } from "@/components/app/stats";
import { plural, shortDate } from "@/lib/app/format";
import { type ChildAnalytics, type TopicRate, childHref, classAndSchool } from "@/lib/app/parent";
import type { Child } from "@/lib/app/types";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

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
  const params = useSearchParams();
  const days = Number(params.get("days"));
  const year = Number(params.get("year"));
  const period = days ? `days=${days}` : year ? `year=${year}` : ALL_TIME;
  const query = useApi<ChildAnalytics>(`/auth/child/${child.id}/analytics?${period}`);
  const name = firstName(child.name) || "Your child";

  return (
    <KeepAsync of={query} rows={4} notFound="This child isn't linked to your account any more.">
      {(a) => {
        const { summary: s } = a;
        if (!a.tests.length && !a.years.length)
          return <Empty icon={ClipboardList} title={`${name} hasn't taken a test yet`}>Scores, subjects and advice show up here after the first one.</Empty>;
        const marked = a.tests.filter((t) => t.status !== "PENDING_REVIEW");
        const strongest = a.subjects[0];
        const weakest = a.subjects.length > 1 ? a.subjects[a.subjects.length - 1] : null;
        return (
          <div className="space-y-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <PeriodSelect years={a.years} value={period} onChange={(p) => router.replace(p === ALL_TIME ? childHref(child.id) : `${childHref(child.id)}&${p}`, { scroll: false })} />
              {s.totalTests > 0 && (
                <Button variant="outline" className="h-11 rounded-xl px-4 print:hidden" disabled={!query.data} onClick={() => window.print()}><Printer aria-hidden /> Print or save as PDF</Button>
              )}
            </div>
            {!s.totalTests && (
              <p className={cardClass}>
                {a.tests.length ? `${name}'s tests from this time are still being marked.` : `${name} took no tests in this time. Choose All time to see earlier ones.`}
              </p>
            )}
            {a.riskAlerts.map((r) => (
              <p key={r.subject} className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
                <span>{name}&apos;s {r.subject} score has dropped in each of the last few tests. It may be worth looking at together.</span>
              </p>
            ))}

            {s.totalTests > 0 && <>
              <Stats
                items={[
                  { label: "Average score", value: `${s.avgScore}%, grade ${s.grade}` },
                  { label: "Tests taken", value: String(a.tests.length) },
                  { label: "Strongest subject", value: strongest.name },
                  { label: "Needs work", value: weakest && weakest.avg < strongest.avg ? weakest.name : "Not known yet" },
                ]}
              />

              <Section title="Scores over time">
                <div className={cn(cardClass, "space-y-4")}>
                  <p>{describePeriod(name, a)}</p>
                  <ScoreTrend tests={marked.toReversed().map((t) => ({ key: t.id, score: t.percentage, date: shortDate(t.createdAt), title: t.title }))} />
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

              {(a.topics.weak.length > 0 || a.topics.strong.length > 0) && (
                <Section title="Topics">
                  <div className={cn(cardClass, "space-y-5")}>
                    <p className="text-sm text-muted-foreground">Counted over every answer {name} has given so far.</p>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <Topics title="Needs work" topics={a.topics.weak} />
                      <Topics title="Strong" topics={a.topics.strong} />
                    </div>
                  </div>
                </Section>
              )}
            </>}

            {a.tests.length > 0 && <div id="tests" className="scroll-mt-24">
              <Section title="Tests">
                <ResultRows
                  rows={a.tests.map((t) => ({
                    key: t.id,
                    href: `/parent/insights/results/${t.id}`,
                    title: t.title,
                    detail: `${t.subject}, ${shortDate(t.createdAt)}`,
                    score: t.percentage,
                    note: t.status === "PENDING_REVIEW" ? "Being marked" : null,
                  }))}
                />
              </Section>
            </div>}
          </div>
        );
      }}
    </KeepAsync>
  );
}

function Topics({ title, topics }: { title: string; topics: TopicRate[] }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      {topics.length ? (
        <ul className="space-y-1.5">
          {topics.map((t) => (
            <li key={`${t.subject}-${t.topic}`} className="flex justify-between gap-4">
              <span className="min-w-0">{t.topic} <span className="text-sm text-muted-foreground">{t.subject}</span></span>
              <span className="shrink-0 text-sm tabular-nums">{t.rate}% correct</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">None yet.</p>
      )}
    </div>
  );
}

function describePeriod(name: string, { learningHabits: h, trend, days }: ChildAnalytics) {
  const did = `${name} took ${plural(h.testsTaken, "test")} on ${days ? `${h.practiceDays} of the last ${days} days` : plural(h.practiceDays, "day")}.`;
  if (!trend) return did;
  return `${did} That's ${plural(Math.abs(trend), "point")} ${trend > 0 ? "higher" : "lower"} on average than the ${days} days before.`;
}
