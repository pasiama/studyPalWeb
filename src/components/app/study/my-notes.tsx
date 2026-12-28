"use client";

import { StickyNote as StickyIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { ActionLink, Async, Empty, PageHeader, Tabs } from "@/components/app/page";
import { courseHref } from "@/lib/app/notes";
import { mergeNotes, useNoteEntries, type NotesGroup } from "@/lib/app/study";
import { useApi } from "@/lib/app/use-api";
import { StickyNote } from "./sticky-notes";

/** Every note a student has written, in the order the topics are taught. */
export function MyNotes() {
  const wanted = useSearchParams().get("subject");
  const entries = useNoteEntries();
  const saved = useApi<NotesGroup[]>("/study/notes");

  // Notes kept on the device while there was no internet belong here as soon as they are sent.
  const { reload } = saved;
  const known = new Set(saved.data?.flatMap((g) => g.notes.map((n) => n.id)));
  const arrived = saved.data ? entries.filter((e) => e.onServer && e.state === "saved" && !known.has(e.id)).map((e) => e.id).join() : "";
  const asked = useRef("");
  useEffect(() => {
    if (!arrived || arrived === asked.current) return;
    asked.current = arrived;
    reload();
  }, [arrived, reload]);

  return (
    <div className="space-y-6">
      <PageHeader title="My notes">Everything you&apos;ve written beside your lessons, in the order of the topics.</PageHeader>
      <Async of={saved} rows={4}>
        {(all) => {
          const groups = all.map((g) => ({ ...g, shown: mergeNotes(g.notes, entries, g.key) })).filter((g) => g.shown.length);
          const subjects = [...new Map(groups.map((g) => [g.subject, g.subjectName]))];
          const subject = subjects.some(([s]) => s === wanted) ? wanted : null;
          const courses = new Map<string, typeof groups>();
          for (const g of groups.filter((x) => !subject || x.subject === subject)) {
            const name = `${g.subjectName}, ${g.className}`;
            courses.set(name, [...(courses.get(name) ?? []), g]);
          }
          if (!groups.length)
            return (
              <Empty icon={StickyIcon} title="No notes yet" action={<ActionLink href="/student/library">Open the library</ActionLink>}>
                Open a lesson and write on a sticky note beside it. It will be kept here.
              </Empty>
            );
          return (
            <>
              {subjects.length > 1 && (
                <Tabs label="Subject" items={[{ label: "All", href: "/student/notes", current: !subject }, ...subjects.map(([s, name]) => ({ label: name, href: `/student/notes?subject=${s}`, current: s === subject }))]} />
              )}
              <div className="space-y-12">
                {[...courses].map(([name, lessons]) => (
                  <section key={name} className="space-y-6">
                    <h2 className="font-display text-2xl font-semibold">{name}</h2>
                    {lessons.map((g, i) => (
                      <section key={g.key} className="space-y-3">
                        {g.topicTitle && g.topicTitle !== lessons[i - 1]?.topicTitle && <p className="text-muted-foreground">{g.topicTitle}</p>}
                        <h3 className="font-display text-lg font-semibold">
                          {g.lesson ? <Link href={`${courseHref("student", g.subject, g.class)}/${g.lesson}`} className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{g.title}</Link> : g.title}
                        </h3>
                        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {g.shown.map((n, k) => <StickyNote key={n.id} note={n} lesson={g.key} n={k + 1} />)}
                        </div>
                      </section>
                    ))}
                  </section>
                ))}
              </div>
            </>
          );
        }}
      </Async>
    </div>
  );
}
