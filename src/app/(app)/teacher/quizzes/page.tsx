"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ActionLink, Async, Empty, PageHeader, SearchField, Tabs, cardClass, rowLinkClass, selectClass } from "@/components/app/page";
import { plural, shortDate } from "@/lib/app/format";
import { type Quiz, quizStatus } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const VIEWS = [
  { key: "", label: "All" },
  { key: "open", label: "Open", status: "PUBLISHED" },
  { key: "draft", label: "Drafts", status: "DRAFT" },
  { key: "closed", label: "Closed", status: "ARCHIVED" },
  { key: "marking", label: "To mark" },
];

export default function QuizzesPage() {
  const view = useSearchParams().get("show") ?? "";
  const quizzes = useApi<Quiz[]>("/quizzes");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const create = <ActionLink href="/teacher/quizzes/new">Create a quiz</ActionLink>;
  const matches = (q: Quiz, key: string) => (key === "marking" ? q.pendingCount > 0 : !key || q.status === VIEWS.find((v) => v.key === key)?.status);
  return (
    <div className="space-y-6">
      <PageHeader title="Quizzes" action={!!quizzes.data?.length && create} />
      <Async of={quizzes}>
        {(all) => {
          if (!all.length)
            return (
              <Empty icon={ClipboardList} title="No quizzes yet" action={create}>
                Write the questions yourself, take them from your question bank, or let AI draft them for you to check.
              </Empty>
            );
          const term = search.trim().toLowerCase();
          const shown = all.filter((q) => matches(q, view) && (!kind || (q.category === "assessment" ? "assessment" : "quiz") === kind) && `${q.title} ${q.subject}`.toLowerCase().includes(term));
          return (
            <div className="space-y-5">
              <Tabs
                label="Quiz lists"
                items={VIEWS.map((v) => ({
                  label: v.label,
                  href: v.key ? `/teacher/quizzes?show=${v.key}` : "/teacher/quizzes",
                  current: view === v.key,
                  count: all.filter((q) => matches(q, v.key)).length,
                }))}
              />
              <div className="flex flex-wrap gap-3">
                {all.length > 6 && <SearchField label="Search quizzes" value={search} onChange={(e) => setSearch(e.target.value)} />}
                <select aria-label="Kind" className={selectClass} value={kind} onChange={(e) => setKind(e.target.value)}>
                  <option value="">All kinds</option>
                  <option value="quiz">Quizzes</option>
                  <option value="assessment">Tests and exams</option>
                </select>
              </div>
              {shown.length ? (
                <ul className="space-y-3">
                  {shown.map((q) => (
                    <li key={q.id}>
                      <Link href={`/teacher/quizzes/${q.id}${view === "marking" ? "?tab=marking" : ""}`} className={cn(cardClass, rowLinkClass, "flex flex-wrap items-center justify-between gap-x-6 gap-y-2")}>
                        <span className="min-w-0 flex-1 basis-64">
                          <span className="block font-medium break-words">{q.title}</span>
                          <span className="block text-sm text-muted-foreground">
                            {q.subject}, {q.level}. {plural(q.questionCount, "question")}, {plural(q.duration, "minute")}. Made {shortDate(q.createdAt)}
                          </span>
                          {q.classrooms.length > 0 && <span className="block text-sm text-muted-foreground">For {q.classrooms.map((c) => c.name).join(", ")}</span>}
                        </span>
                        <span className="text-sm sm:text-right">
                          <span className="block font-semibold">{quizStatus(q.status)}</span>
                          <span className="block text-muted-foreground">
                            {q.pendingCount > 0 ? `${plural(q.pendingCount, "paper")} to mark` : `${plural(q.submissionCount, "paper")} handed in`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">{view === "marking" ? "Nothing to mark. Papers with essays show up here when students hand them in." : "No quizzes here."}</p>
              )}
            </div>
          );
        }}
      </Async>
    </div>
  );
}
