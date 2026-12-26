"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/components/app/auth-provider";
import { ActionLink, Async } from "@/components/app/page";
import { type Result, ResultView } from "@/components/app/result-view";
import { PaperSummary } from "@/components/app/teacher/paper-summary";
import { useApi } from "@/lib/app/use-api";

type WithStudent = Result & { user?: { name: string | null }; test: Result["test"] & { teacherId?: string | null } };

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const result = useApi<WithStudent>(`/tests/submissions/${id}`);
  return (
    <Async of={result} rows={4} notFound="We couldn't find this result.">
      {(r) => (
        <ResultView
          r={r}
          child={r.user?.name?.trim().split(/\s+/)[0] || "The student"}
          back={{ href: `/teacher/students/${r.userId}`, label: r.user?.name ?? "Student" }}
          summary={r.status !== "PENDING_REVIEW" && r.test.teacherId === user?.id && <PaperSummary quizId={r.testId} studentId={r.userId} paperId={r.id} />}
          action={r.status === "PENDING_REVIEW" && r.test.teacherId === user?.id && <ActionLink href={`/teacher/quizzes/${r.testId}?tab=marking`}>Mark this paper</ActionLink>}
        />
      )}
    </Async>
  );
}
