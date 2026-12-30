"use client";

import { ChevronRight, FileText, PencilLine } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Choices } from "@/components/app/form";
import { ActionLink, Async, Empty, PageHeader, SearchField, cardClass, rowLinkClass } from "@/components/app/page";
import { plural } from "@/lib/app/format";
import type { Submission } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

/** Past questions are dated exam papers. Practice is everything else StudyPal has set. */
type Kind = "past" | "practice";

const COPY = {
  past: {
    title: "Past questions",
    href: "/student/past-questions",
    intro: "Real exam papers by year. Each one is timed like the real exam.",
    none: "Past papers will appear here once they're added.",
    icon: FileText,
  },
  practice: {
    title: "Practice",
    href: "/student/practice",
    intro: "Question sets by topic. Pick a subject, then a set.",
    none: "Practice questions will appear here once they're added.",
    icon: PencilLine,
  },
} as const;

type Subject = { name: string; questions: number; totalTests: number; category: string };
const CATEGORIES = ["All", "Science", "Languages", "Social", "Academic"] as const;

export function SubjectList({ kind }: { kind: Kind }) {
  const copy = COPY[kind];
  const noun = kind === "past" ? "paper" : "set";
  const subjects = useApi<Subject[]>(`/tests/subjects?kind=${kind}`);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");

  return (
    <div className="space-y-6">
      <PageHeader title={copy.title}>{copy.intro}</PageHeader>
      <Async of={subjects} rows={5}>
        {(all) => {
          const shown = all
            .filter((s) => s.questions > 0 && (category === "All" || s.category === category))
            .filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
            .sort((a, b) => a.name.localeCompare(b.name));
          return (
            <>
              <SearchField label="Search subjects" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Choices label="Subject area" options={CATEGORIES} value={category} onToggle={setCategory} />
              {shown.length ? (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((s) => (
                    <li key={s.name}>
                      <Link
                        href={`${copy.href}/${encodeURIComponent(s.name)}`}
                        className={cn(cardClass, rowLinkClass, "flex h-full items-center justify-between gap-3")}
                      >
                        <span>
                          <span className="block font-display text-lg font-semibold">{s.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {plural(s.totalTests, noun)}, {plural(s.questions, "question")}
                          </span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty icon={copy.icon} title={all.length ? "No subjects match" : `No ${noun}s yet`}>
                  {all.length ? "Try a different word, or choose All." : copy.none}
                </Empty>
              )}
            </>
          );
        }}
      </Async>
    </div>
  );
}

type Paper = {
  id: string;
  year: number | null;
  title: string;
  questions: number;
};

export function PaperList({ kind }: { kind: Kind }) {
  const copy = COPY[kind];
  const subject = decodeURIComponent(useParams<{ subject: string }>().subject);
  const papers = useApi<Paper[]>(`/tests/years/${encodeURIComponent(subject)}?kind=${kind}`);
  const { data: results } = useApi<Submission[]>("/tests/all-submissions");

  return (
    <div className="space-y-6">
      <PageHeader title={subject} back={{ href: copy.href, label: "All subjects" }} />
      <Async of={papers}>
        {(all) => {
          const list = all.filter((p) => p.questions > 0);
          if (!list.length)
            return (
              <Empty icon={copy.icon} title={`Nothing for ${subject} yet`}>
                Check back soon, or choose another subject.
              </Empty>
            );
          return (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {list.map((p) => {
                // Newest first, so this is the latest attempt.
                const last = results?.find((r) => r.testId === p.id);
                return (
                  <li key={p.id} className={cn(cardClass, "flex flex-wrap items-center gap-x-6 gap-y-3 rounded-none border-0")}>
                    {p.year && <span className="w-14 font-display text-xl font-bold tabular-nums">{p.year}</span>}
                    <div className="min-w-48 flex-1">
                      <p className="font-medium">{p.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {plural(p.questions, "question")}
                        {last && `. Last score ${last.score ?? 0} out of ${last.maxScore}, grade ${last.grade}`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {last && (
                        <ActionLink href={`/student/progress/results/${last.id}`} variant="outline">
                          See result
                        </ActionLink>
                      )}
                      <ActionLink href={`/student/test/${p.id}`} variant={last ? "outline" : "default"}>
                        {last ? "Try again" : "Start"}
                      </ActionLink>
                    </div>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </Async>
    </div>
  );
}
