"use client";

import { BarChart3 } from "lucide-react";
import { Async, Empty, Meter, Section, cardClass } from "@/components/app/page";
import { ResultRows } from "@/components/app/result-rows";
import { Stats } from "@/components/app/stats";
import { plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type QuizAnalytics = {
  totalStudents: number;
  totalSubmissions: number;
  completionRate: number;
  avgScore: number;
  highestScore: number;
  lowestScore: number;
  weakTopics: { topic: string; correctRate: number; attempts: number }[];
  scoreDistribution: { range: string; count: number }[];
  studentRankings: { submissionId: string; status: string; name: string; score: number; maxScore: number; percentage: number; grade: string; completedAt: string }[];
};

export function QuizResults({ quizId }: { quizId: string }) {
  const analytics = useApi<QuizAnalytics>(`/quizzes/${quizId}/analytics`);
  return (
    <Async of={analytics} rows={4}>
      {(a) => {
        if (!a.totalSubmissions) return <Empty icon={BarChart3} title="Nobody has taken this yet">Scores show up here as students hand in.</Empty>;
        const most = Math.max(...a.scoreDistribution.map((b) => b.count), 1);
        const waiting = a.studentRankings.filter((s) => s.status === "PENDING_REVIEW").length;
        return (
          <div className="space-y-8">
            <Stats
              items={[
                { label: "Average", value: `${a.avgScore}%` },
                { label: "Highest", value: `${a.highestScore}%` },
                { label: "Lowest", value: `${a.lowestScore}%` },
                { label: "Papers handed in", value: a.totalStudents ? `${a.totalSubmissions}, by ${a.completionRate}% of students` : String(a.totalSubmissions) },
              ]}
            />
            {waiting > 0 && <p className="text-muted-foreground">{plural(waiting, "paper")} still {waiting === 1 ? "has" : "have"} answers to mark, so these numbers may go up.</p>}
            <div className="grid gap-8 lg:grid-cols-2">
              <Section title="Spread of scores">
                <dl className={cn(cardClass, "space-y-3")}>
                  {a.scoreDistribution.map((b) => (
                    <div key={b.range} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3">
                      <dt className="text-sm tabular-nums">{b.range}%</dt>
                      <Meter value={(b.count / most) * 100} label={`Papers scoring ${b.range}%`} className="bg-transparent" />
                      <dd className="text-right text-sm tabular-nums">{plural(b.count, "paper")}</dd>
                    </div>
                  ))}
                </dl>
              </Section>
              <Section title="Weakest topics">
                <ul className={cn(cardClass, "space-y-4")}>
                  {a.weakTopics.map((t) => (
                    <li key={t.topic} className="space-y-2">
                      <div className="flex justify-between gap-4">
                        <span className="font-medium">{t.topic}</span>
                        <span className="shrink-0 text-sm tabular-nums">{t.correctRate}% correct</span>
                      </div>
                      <Meter value={t.correctRate} label={`${t.topic}, answers correct`} />
                    </li>
                  ))}
                </ul>
              </Section>
            </div>
            <Section title="Papers, highest first">
              <ResultRows
                rows={a.studentRankings.map((s) => ({
                  key: s.submissionId,
                  href: `/teacher/results/${s.submissionId}`,
                  title: s.name,
                  detail: `${s.score} of ${plural(s.maxScore, "mark")}. Handed in ${shortDate(s.completedAt)}`,
                  score: s.percentage,
                  note: s.status === "PENDING_REVIEW" ? "Being marked" : `Grade ${s.grade}`,
                }))}
              />
            </Section>
          </div>
        );
      }}
    </Async>
  );
}
