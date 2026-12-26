import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { percent, shortDate } from "@/lib/app/format";
import type { Submission } from "@/lib/app/student";

export function ResultList({ results }: { results: Submission[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {results.map((r) => (
        <li key={r.id}>
          <Link
            href={`/student/progress/results/${r.id}`}
            className="flex items-center gap-4 p-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.test.title}</span>
              <span className="block text-sm text-muted-foreground">
                {r.test.subject}, {shortDate(r.createdAt)}
                {r.isClassTest && ", class test"}
              </span>
            </span>
            <span className="text-right">
              <span className="block font-display font-semibold tabular-nums">{percent(r.score, r.maxScore ?? r.test.totalMarks)}%</span>
              <span className="block text-sm text-muted-foreground">{r.grade}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
