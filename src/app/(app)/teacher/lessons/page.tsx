"use client";

import { NotebookPen } from "lucide-react";
import Link from "next/link";
import { ActionLink, Async, Empty, PageHeader, cardClass, rowLinkClass } from "@/components/app/page";
import { plural, shortDate } from "@/lib/app/format";
import type { Lesson } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function LessonsPage() {
  const lessons = useApi<Lesson[]>("/lessons/list");
  const create = <ActionLink href="/teacher/lessons/new">Create a lesson</ActionLink>;
  return (
    <div className="space-y-6">
      <PageHeader title="Lessons" action={!!lessons.data?.length && create}>Keep your notes, recordings and links for a topic together.</PageHeader>
      <Async of={lessons}>
        {(all) =>
          all.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {all.map((l) => (
                <li key={l.id}>
                  <Link href={`/teacher/lessons/${l.id}`} className={cn(cardClass, rowLinkClass, "block h-full space-y-1")}>
                    <span className="block font-display text-lg font-semibold">{l.title}</span>
                    <span className="block text-sm text-muted-foreground">{l.subject}, {l.topic}, {l.level}</span>
                    <span className="block text-sm text-muted-foreground">
                      {l.attachments.length ? plural(l.attachments.length, "attachment") : "No attachments"}. {l.classroom ? `For ${l.classroom.name}` : "Not in a class"}, {shortDate(l.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={NotebookPen} title="No lessons yet" action={create}>Add PDFs, recordings, videos and links for a topic you teach.</Empty>
          )
        }
      </Async>
    </div>
  );
}
