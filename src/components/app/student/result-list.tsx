import { ResultRows } from "@/components/app/result-rows";
import { percent, shortDate } from "@/lib/app/format";
import type { Submission } from "@/lib/app/student";

export function ResultList({ results }: { results: Submission[] }) {
  return (
    <ResultRows
      rows={results.map((r) => ({
        key: r.id,
        href: `/student/progress/results/${r.id}`,
        title: r.test.title,
        detail: `${r.test.subject}, ${shortDate(r.createdAt)}${r.isClassTest ? ", class test" : ""}`,
        score: percent(r.score, r.maxScore ?? r.test.totalMarks),
        note: r.grade,
      }))}
    />
  );
}
