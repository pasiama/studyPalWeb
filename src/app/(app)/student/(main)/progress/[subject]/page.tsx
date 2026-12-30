"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ActionLink, Async, Empty, PageHeader, Section, cardClass } from "@/components/app/page";
import { TopicList } from "@/components/app/student/topic-list";
import { lessonHref, percent, shortDate } from "@/lib/app/format";
import type { Analytics } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Sitting = {
  id: string;
  testTitle: string;
  score: number;
  totalMarks: number | null;
  grade: string;
  createdAt: string;
  level: string;
  missedTopics: string[];
};

export default function SubjectProgressPage() {
  const subject = decodeURIComponent(useParams<{ subject: string }>().subject);
  const history = useApi<Sitting[]>(`/library/analytics/subject/${encodeURIComponent(subject)}`);
  const { data: analytics } = useApi<Analytics>("/library/analytics");
  const topics = analytics?.subjects.find((s) => s.subject === subject)?.topics ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title={subject}
        back={{ href: "/student/progress?tab=subjects", label: "All subjects" }}
        action={<ActionLink href={`/student/past-questions/${encodeURIComponent(subject)}`}>Practise {subject}</ActionLink>}
      />
      {topics.length > 0 && (
        <Section title="Topics, weakest first">
          <TopicList topics={[...topics].sort((a, b) => percent(a.correctCount, a.correctCount + a.wrongCount) - percent(b.correctCount, b.correctCount + b.wrongCount))} />
        </Section>
      )}
      <Section title="Tests you've taken">
        <Async of={history}>
          {(tests) =>
            tests.length ? (
              <ul className="space-y-3">
                {tests.map((t) => (
                  <li key={t.id} className={cn(cardClass, "space-y-3")}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <Link href={`/student/progress/results/${t.id}`} className="rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                        {t.testTitle}
                      </Link>
                      <p className="tabular-nums">
                        <span className="font-display font-semibold">{t.score}{t.totalMarks ? ` out of ${t.totalMarks}` : " marks"}</span>, grade {t.grade}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground">{shortDate(t.createdAt)}</p>
                    {t.missedTopics.length > 0 && (
                      <p className="text-sm">
                        Lost marks in{" "}
                        {t.missedTopics.map((topic, i) => (
                          <span key={topic}>
                            {i > 0 && ", "}
                            <Link href={lessonHref(subject, topic, t.level)} className="rounded-sm font-medium text-brand-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                              {topic}
                            </Link>
                          </span>
                        ))}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={FileText} title={`No ${subject} tests yet`} />
            )
          }
        </Async>
      </Section>
    </div>
  );
}
