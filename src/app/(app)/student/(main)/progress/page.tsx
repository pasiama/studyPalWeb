"use client";

import { BarChart3, CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ActionLink, Async, Empty, Meter, PageHeader, Section, Tabs, cardClass, rowLinkClass, selectClass } from "@/components/app/page";
import { ResultList } from "@/components/app/student/result-list";
import { ScoreTrend } from "@/components/app/score-trend";
import { TopicList } from "@/components/app/student/topic-list";
import { percent, plural, shortDate } from "@/lib/app/format";
import { type Analytics, type Submission, focusTopics } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "scores", label: "Scores" },
  { key: "subjects", label: "Subjects" },
  { key: "topics", label: "Topics to work on" },
];

export default function ProgressPage() {
  const tab = useSearchParams().get("tab") ?? "scores";
  return (
    <div className="space-y-6">
      <PageHeader title="Progress" action={<ActionLink href="/student/progress/grades" variant="outline">Final grades</ActionLink>} />
      <Tabs
        label="Progress views"
        items={TABS.map((t) => ({ label: t.label, href: `/student/progress?tab=${t.key}`, current: tab === t.key }))}
      />
      {tab === "subjects" ? <Subjects /> : tab === "topics" ? <Topics /> : <Scores />}
    </div>
  );
}

const nothingYet = (
  <Empty icon={BarChart3} title="No results yet" action={<ActionLink href="/student/past-questions">Take a test</ActionLink>}>
    Finish a test and your scores will build up here.
  </Empty>
);

/** Days in a row with at least one test, counting back from today or yesterday. */
function streak(results: Submission[]) {
  const days = new Set(results.map((r) => new Date(r.createdAt).toDateString()));
  const day = new Date();
  if (!days.has(day.toDateString())) day.setDate(day.getDate() - 1);
  let n = 0;
  while (days.has(day.toDateString())) {
    n++;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

function Scores() {
  const results = useApi<Submission[]>("/tests/all-submissions");
  const [subject, setSubject] = useState("");
  const [count, setCount] = useState(10);
  return (
    <Async of={results} rows={4}>
      {(all) => {
        if (!all.length) return nothingYet;
        const subjects = [...new Set(all.map((r) => r.test.subject))].sort();
        const shown = all.filter((r) => !subject || r.test.subject === subject);
        const average = Math.round(shown.reduce((n, r) => n + percent(r.score, r.maxScore ?? r.test.totalMarks), 0) / shown.length);
        const days = streak(all);
        return (
          <div className="space-y-6">
            <select aria-label="Subject" className={selectClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map((s) => <option key={s}>{s}</option>)}
            </select>
            <div className={cn(cardClass, "space-y-4")}>
              <p>
                Average <span className="font-display text-xl font-semibold">{average}%</span> across {plural(shown.length, "test")}
                {days > 1 && `. You've practised ${days} days in a row.`}
              </p>
              <ScoreTrend
                tests={shown
                  .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
                  .map((r) => ({ key: r.id, title: r.test.title, date: shortDate(r.createdAt), score: percent(r.score, r.maxScore ?? r.test.totalMarks) }))}
              />
            </div>
            <Section title="Your results">
              <ResultList results={shown.slice(0, count)} />
              {shown.length > count && (
                <button type="button" onClick={() => setCount(count + 20)} className="rounded-md py-2 font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                  Show more
                </button>
              )}
            </Section>
          </div>
        );
      }}
    </Async>
  );
}

function Subjects() {
  const analytics = useApi<Analytics>("/library/analytics");
  return (
    <Async of={analytics}>
      {({ subjects }) =>
        subjects.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {[...subjects].sort((a, b) => a.avgScore - b.avgScore).map((s) => (
              <li key={s.subject}>
                <Link href={`/student/progress/${encodeURIComponent(s.subject)}`} className={cn(cardClass, rowLinkClass, "block space-y-3")}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-display text-lg font-semibold">{s.subject}</span>
                    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                  </span>
                  <Meter value={s.avgScore} label={`${s.subject}: questions answered correctly`} />
                  <span className="flex justify-between gap-3 text-sm text-muted-foreground">
                    <span>{s.avgScore}% of questions correct</span>
                    <span>{plural(s.testsTaken, "test")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          nothingYet
        )
      }
    </Async>
  );
}

function Topics() {
  const analytics = useApi<Analytics>("/library/analytics");
  return (
    <Async of={analytics}>
      {(a) => {
        if (!a.subjects.length) return nothingYet;
        const topics = focusTopics(a);
        return topics.length ? (
          <div className="space-y-4">
            <p className="text-muted-foreground">You get these wrong at least as often as you get them right. Start at the top.</p>
            <TopicList topics={topics} showSubject />
          </div>
        ) : (
          <Empty icon={CheckCircle2} title="No weak topics right now">You&apos;re getting more right than wrong in every topic you&apos;ve practised.</Empty>
        );
      }}
    </Async>
  );
}
