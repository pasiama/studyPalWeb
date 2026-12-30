import Link from "next/link";
import { cardClass } from "@/components/app/page";
import { cn } from "@/lib/utils";

export type SetResult = {
  subject: string;
  name: string;
  score: number | null;
  grade: string | null;
  parts: {
    kind: "Objective" | "Written" | "Practical";
    testId: string;
    status: "NOT_TAKEN" | "MARKING" | "MARKED";
    submissionId: string | null;
    score: number | null;
    maxScore: number | null;
  }[];
};

const link = "rounded-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring";

/** One card per practice set: each part's score, then the set's score and BECE grade. */
export function SetResults({ sets }: { sets: SetResult[] }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {sets.map((s) => {
        const left = s.parts.filter((p) => p.status === "NOT_TAKEN").map((p) => p.kind.toLowerCase());
        return (
          <li key={`${s.subject} ${s.name}`} className={cn(cardClass, "flex flex-col gap-3")}>
            <div>
              <p className="font-display font-semibold">{s.name}</p>
              <p className="text-sm text-muted-foreground">{s.subject}</p>
            </div>
            <dl className="divide-y text-sm">
              {s.parts.map((p) => (
                <div key={p.kind} className="flex items-center justify-between gap-3 py-2">
                  <dt>{p.kind}</dt>
                  <dd className="tabular-nums">
                    {p.status === "NOT_TAKEN" ? (
                      <Link href={`/student/test/${p.testId}`} className={cn(link, "text-brand-ink")}>
                        Take it
                      </Link>
                    ) : (
                      <Link href={`/student/progress/results/${p.submissionId}`} className={link}>
                        {p.status === "MARKING" ? "Waiting to be marked" : `${p.score} out of ${p.maxScore}`}
                      </Link>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            {s.grade ? (
              <p className="mt-auto border-t pt-3">
                Set score <span className="font-display text-xl font-bold tabular-nums">{s.score}%</span>, grade{" "}
                <span className="font-display text-xl font-bold">{s.grade}</span>
              </p>
            ) : (
              <p className="mt-auto border-t pt-3 text-sm text-muted-foreground">
                {left.length ? `Take the ${left.join(" and ")} to get your grade.` : "Your grade appears once marking is done."}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
