"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { ActionLink, Async, Empty, PageHeader, cardClass } from "@/components/app/page";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Grade = {
  subject: string;
  year: number | null;
  status: "Complete" | "Incomplete";
  finalScore: number;
  finalGrade: string;
  p1Contribution: number;
  p2Contribution: number;
  p1Score: string;
  p2Score: string;
  paper1: { id: string } | null;
  paper2: { id: string } | null;
};

export default function GradesPage() {
  const grades = useApi<Grade[]>("/tests/collated");
  return (
    <div className="space-y-6">
      <PageHeader title="Final grades" back={{ href: "/student/progress", label: "Progress" }}>
        Paper 1 counts for 30% and Paper 2 for 70%. Take both papers of a year to get a final grade.
      </PageHeader>
      <Async of={grades}>
        {(all) => {
          // Class quizzes have no year, so they can't make up a final grade.
          const papers = all.filter((g) => g.year);
          if (!papers.length)
            return (
              <Empty icon={FileText} title="No past papers taken yet" action={<ActionLink href="/student/past-questions">Choose a paper</ActionLink>}>
                Take Paper 1 and Paper 2 of the same subject and year.
              </Empty>
            );
          return (
            <ul className="grid gap-3 md:grid-cols-2">
              {papers.map((g) => (
                <li key={`${g.subject}-${g.year}`} className={cn(cardClass, "space-y-4")}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-semibold">{g.subject}</h2>
                      <p className="text-sm text-muted-foreground">{g.year}</p>
                    </div>
                    {g.status === "Complete" ? (
                      <p className="text-right">
                        <span className="block font-display text-2xl font-bold">{g.finalGrade}</span>
                        <span className="text-sm text-muted-foreground">{g.finalScore}%</span>
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Take Paper {g.paper1 ? 2 : 1} for a grade</p>
                    )}
                  </div>
                  <dl className="grid grid-cols-2 gap-4 border-t pt-4 text-sm">
                    {([[1, g.paper1, g.p1Score, g.p1Contribution, 30], [2, g.paper2, g.p2Score, g.p2Contribution, 70]] as const).map(
                      ([n, paper, score, points, weight]) => (
                        <div key={n}>
                          <dt className="text-muted-foreground">Paper {n}</dt>
                          <dd>
                            {paper ? (
                              <Link href={`/student/progress/results/${paper.id}`} className="rounded-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                                {score.replace("/", " out of ")}
                              </Link>
                            ) : (
                              <Link href={`/student/past-questions/${encodeURIComponent(g.subject)}`} className="rounded-sm font-medium text-brand-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                                Take this paper
                              </Link>
                            )}
                            {paper && <span className="block text-muted-foreground">{points} of {weight} points</span>}
                          </dd>
                        </div>
                      ),
                    )}
                  </dl>
                </li>
              ))}
            </ul>
          );
        }}
      </Async>
    </div>
  );
}
