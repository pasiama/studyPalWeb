"use client";

import { ClipboardList, FileText, MessagesSquare, Users } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Modal } from "@/components/app/modal";
import { ActionLink, Async, Empty, PageHeader, Tabs, cardClass, rowLinkClass } from "@/components/app/page";
import { Avatar } from "@/components/app/picture";
import { RichText } from "@/components/app/rich-text";
import { ClassStream } from "@/components/app/class-stream";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { ago, percent, plural, shortDate } from "@/lib/app/format";
import type { Submission } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Note = { id: string; title: string; fileUrl: string | null; content: string | null; createdAt: string };
type Assigned = { id: string; dueDate: string | null; test: { id: string; title: string; subject: string; duration: number } };
type Classroom = {
  id: string;
  name: string;
  subject: string;
  level: string;
  description: string | null;
  teacher: { name: string | null };
  notes: Note[];
  assignedTests: Assigned[];
  students: { studentId: string; student: { id: string; name: string | null; avatarUrl: string | null } }[];
};

/** Teachers see this as engagement. It never blocks or interrupts the student. */
const log = (classId: string, eventType: string, metadata?: object) =>
  api(`/classrooms/${classId}/activity/log`, { method: "POST", body: { eventType, metadata } }).catch(() => {});

export default function ClassroomPage() {
  const { id } = useParams<{ id: string }>();
  const tab = useSearchParams().get("tab") ?? "stream";
  const classroom = useApi<Classroom>(`/classrooms/${id}`);
  const base = `/student/classrooms/${id}`;

  useEffect(() => {
    const from = Date.now();
    void log(id, "class_joined");
    return () => void log(id, "class_left", { durationSeconds: Math.round((Date.now() - from) / 1000) });
  }, [id]);

  return (
    <Async of={classroom} rows={4} notFound="You're not a member of this class.">
      {(c) => (
        <div className="space-y-6">
          <PageHeader title={c.name} back={{ href: "/student/classrooms", label: "All classes" }}>
            <p>{c.subject}, {c.level}. Taught by {c.teacher.name ?? "your teacher"}.</p>
            {c.description && <p className="mt-2">{c.description}</p>}
          </PageHeader>
          <Tabs
            label="Class views"
            items={[
              { key: "stream", label: "Stream" },
              { key: "assignments", label: "Assignments", count: c.assignedTests.length },
              { key: "materials", label: "Materials", count: c.notes.length },
              { key: "discussions", label: "Discussions" },
              { key: "people", label: "Classmates", count: c.students.length },
            ].map((t) => ({ label: t.label, count: t.count, href: t.key === "stream" ? base : `${base}?tab=${t.key}`, current: tab === t.key }))}
          />
          {tab === "assignments" ? (
            <Assignments c={c} />
          ) : tab === "materials" ? (
            <Materials c={c} />
          ) : tab === "discussions" ? (
            <Discussions classId={id} />
          ) : tab === "people" ? (
            <People c={c} />
          ) : (
            <ClassStream classId={id} />
          )}
        </div>
      )}
    </Async>
  );
}

function Assignments({ c }: { c: Classroom }) {
  const results = useApi<Submission[]>("/tests/all-submissions");
  // Fixed for the life of the page so that rendering stays predictable.
  const [now] = useState(() => Date.now());
  if (!c.assignedTests.length) return <Empty icon={ClipboardList} title="No assignments yet">Tests your teacher sets will show up here.</Empty>;
  return (
    <Async of={results}>
      {(all) => (
        <ul className="space-y-3">
          {c.assignedTests.map((a) => {
            const done = all.find((r) => r.testId === a.test.id);
            const late = !!a.dueDate && new Date(a.dueDate).getTime() < now;
            return (
              <li key={a.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-4")}>
                <div>
                  <p className="font-medium">{a.test.title}</p>
                  <p className={cn("text-sm", late && !done ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {done
                      ? `Handed in ${shortDate(done.createdAt)}. You scored ${percent(done.score, done.maxScore)}%`
                      : `${a.dueDate ? `${late ? "Was due" : "Due"} ${shortDate(a.dueDate)}. ` : ""}${a.test.duration > 0 ? plural(a.test.duration, "minute") : "No time limit"}`}
                  </p>
                </div>
                {done ? (
                  <ActionLink href={`/student/progress/results/${done.id}`} variant="outline">See result</ActionLink>
                ) : (
                  <ActionLink href={`/student/test/${a.test.id}?class=${c.id}`}>Start</ActionLink>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Async>
  );
}

function Materials({ c }: { c: Classroom }) {
  const [reading, setReading] = useState<Note | null>(null);
  if (!c.notes.length) return <Empty icon={FileText} title="No materials yet">Notes and files from your teacher will show up here.</Empty>;
  const kind = (n: Note) => (n.fileUrl ? (n.fileUrl.split("?")[0].match(/\.(\w{2,5})$/)?.[1].toUpperCase() ?? "File") : "Note");
  const opened = (n: Note) => log(c.id, "resource_viewed", { noteId: n.id });
  return (
    <>
      <ul className="space-y-3">
        {c.notes.map((n) => (
          <li key={n.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-4")}>
            <div className="min-w-0">
              <p className="font-medium break-words">{n.title}</p>
              <p className="text-sm text-muted-foreground">{kind(n)}, {shortDate(n.createdAt)}</p>
            </div>
            {n.fileUrl ? (
              <Button render={<a href={n.fileUrl} target="_blank" rel="noreferrer" onClick={() => void opened(n)} />} nativeButton={false} variant="outline" className="h-11 rounded-xl px-5">
                Open file
              </Button>
            ) : (
              <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => { setReading(n); void opened(n); }}>Read</Button>
            )}
          </li>
        ))}
      </ul>
      <Modal open={!!reading} onClose={() => setReading(null)} title={reading?.title ?? ""}>
        <RichText text={reading?.content} />
      </Modal>
    </>
  );
}

type Room = {
  id: string;
  title: string;
  description: string | null;
  messages: { content: string; senderName: string; createdAt: string }[];
};

function Discussions({ classId }: { classId: string }) {
  const rooms = useApi<Room[]>(`/discussions/classrooms/${classId}/rooms`);
  return (
    <Async of={rooms}>
      {(all) =>
        all.length ? (
          <ul className="space-y-3">
            {all.map((r) => (
              <li key={r.id}>
                <Link href={`/student/classrooms/${classId}/discussions/${r.id}`} className={cn(cardClass, rowLinkClass, "block space-y-1")}>
                  <span className="block font-display text-lg font-semibold">{r.title}</span>
                  {r.description && <span className="block text-sm">{r.description}</span>}
                  <span className="block truncate text-sm text-muted-foreground">
                    {r.messages[0] ? `${r.messages[0].senderName}: ${r.messages[0].content || "sent a file"}, ${ago(r.messages[0].createdAt)}` : "No messages yet"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={MessagesSquare} title="No discussions yet">Your teacher opens these when there&apos;s something to talk about.</Empty>
        )
      }
    </Async>
  );
}

function People({ c }: { c: Classroom }) {
  const { user } = useAuth();
  if (!c.students.length) return <Empty icon={Users} title="Nobody has joined yet" />;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {c.students.map(({ student: s }) => (
        <li key={s.id} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
          <Avatar name={s.name} src={s.avatarUrl} />
          <span className="min-w-0 truncate font-medium">{s.name ?? "Student"}{s.id === user?.id && " (you)"}</span>
        </li>
      ))}
    </ul>
  );
}
