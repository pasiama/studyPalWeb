"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Choices } from "@/components/app/form";
import { Subjects } from "@/components/app/library/subjects";
import { LessonSubjects } from "@/components/app/notes/subjects";
import { ActionLink, Async, Empty, PageHeader, SearchField, Section, Tabs, cardClass, rowLinkClass, selectClass } from "@/components/app/page";
import { lessonHref, plural } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Lesson = {
  id: string;
  subject: string;
  topicName: string;
  level: string;
  estimatedMinutes: number;
  questionCount: number;
  completion: number;
  practiced: boolean;
};

export default function LibraryPage() {
  const ai = useSearchParams().get("tab") === "ai";
  return (
    <div className="space-y-6">
      <PageHeader title="Library">Read up on a topic before you practise it.</PageHeader>
      <Tabs
        label="Library views"
        items={[
          { label: "Lesson notes", href: "/student/library", current: !ai },
          { label: "AI lessons", href: "/student/library?tab=ai", current: ai },
        ]}
      />
      {ai ? (
        <AiLessons />
      ) : (
        <>
          <LessonSubjects area="student" />
          <Section title="Topic notes">
            <Subjects area="student" />
          </Section>
        </>
      )}
    </div>
  );
}

const FILTERS = ["All", "Needs work", "Practised", "New"] as const;

function AiLessons() {
  const lessons = useApi<Lesson[]>("/library");
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  return (
    <Async of={lessons} rows={5}>
      {(all) => {
        if (!all.length)
          return (
            <Empty icon={Sparkles} title="No AI lessons yet" action={<ActionLink href="/student/past-questions">Take a test</ActionLink>}>
              When you lose marks on a topic, choose Study this and a lesson is written for it. It&apos;s then kept here.
            </Empty>
          );
        const term = search.trim().toLowerCase();
        const shown = all.filter(
          (l) =>
            (!subject || l.subject === subject) &&
            `${l.topicName} ${l.subject}`.toLowerCase().includes(term) &&
            (filter === "All" || (filter === "New" ? !l.practiced : l.practiced && (filter === "Practised" || l.completion < 60))),
        );
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-3">
              <SearchField label="Search topics" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select aria-label="Subject" className={selectClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="">All subjects</option>
                {[...new Set(all.map((l) => l.subject))].sort().map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <Choices label="Show" options={FILTERS} value={filter} onToggle={setFilter} />
            {shown.length ? (
              <ul className="grid gap-3 md:grid-cols-2">
                {shown.map((l) => (
                  <li key={l.id}>
                    <Link href={lessonHref(l.subject, l.topicName, l.level)} className={cn(cardClass, rowLinkClass, "block h-full space-y-2")}>
                      <span className="block text-sm text-muted-foreground">{l.subject}, {l.level}</span>
                      <span className="block font-display text-lg font-semibold">{l.topicName}</span>
                      <span className="block text-sm text-muted-foreground">
                        {l.estimatedMinutes} min read, {plural(l.questionCount, "practice question")}
                        {l.practiced && `. ${l.completion}% correct so far`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Sparkles} title="No lessons match">Try another word or filter.</Empty>
            )}
          </div>
        );
      }}
    </Async>
  );
}
