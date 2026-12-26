"use client";

import { useParams } from "next/navigation";
import { ActionLink, Async } from "@/components/app/page";
import { type Result, ResultView } from "@/components/app/result-view";
import { useApi } from "@/lib/app/use-api";

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const result = useApi<Result>(`/tests/submissions/${id}`);
  return (
    <Async of={result} rows={4} notFound="We couldn't find this result.">
      {(r) => (
        <ResultView
          r={r}
          back={{ href: "/student/progress", label: "Progress" }}
          action={<ActionLink href={`/student/test/${r.testId}`} variant="outline">Take it again</ActionLink>}
        />
      )}
    </Async>
  );
}
