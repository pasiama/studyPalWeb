"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/components/app/auth-provider";
import { Async } from "@/components/app/page";
import { type Result, ResultView } from "@/components/app/result-view";
import { firstName } from "@/components/app/stats";
import { childHref } from "@/lib/app/parent";
import { useApi } from "@/lib/app/use-api";

const MISSING = "We couldn't find this result.";

export default function ChildResultPage() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const result = useApi<Result>(`/tests/submissions/${id}`);
  return (
    <Async of={result} rows={4} notFound={MISSING}>
      {(r) => {
        const child = user?.studentLinks?.find((l) => l.student.id === r.userId)?.student;
        if (!child) return <p role="alert" className="rounded-2xl border p-5">{MISSING}</p>;
        const name = firstName(child.name) || "Your child";
        return <ResultView r={r} child={name} back={{ href: childHref(child.id), label: `${name}'s insights` }} />;
      }}
    </Async>
  );
}
