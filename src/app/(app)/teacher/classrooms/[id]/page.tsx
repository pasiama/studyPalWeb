"use client";

import { useParams, useSearchParams } from "next/navigation";
import { ClassStream } from "@/components/app/class-stream";
import { Async, PageHeader, Tabs } from "@/components/app/page";
import { ClassDiscussions } from "@/components/app/teacher/class-discussions";
import { ClassMaterials } from "@/components/app/teacher/class-materials";
import { ClassQuizzes } from "@/components/app/teacher/class-quizzes";
import { ClassResults } from "@/components/app/teacher/class-results";
import { AnnouncementForm } from "@/components/app/teacher/class-stream-composer";
import { ClassStudents } from "@/components/app/teacher/class-students";
import type { Classroom } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";

export default function ClassroomPage() {
  const { id } = useParams<{ id: string }>();
  const tab = useSearchParams().get("tab") ?? "stream";
  const classroom = useApi<Classroom>(`/classrooms/${id}`);
  const base = `/teacher/classrooms/${id}`;
  return (
    <Async of={classroom} rows={4} notFound="This isn't one of your classes.">
      {(c) => (
        <div className="space-y-6">
          <PageHeader title={c.name} back={{ href: "/teacher/classrooms", label: "All classes" }}>
            <p>{c.subject}, {c.level}. Class code <span className="font-semibold text-foreground select-all">{c.inviteCode}</span></p>
            {c.description && <p className="mt-2">{c.description}</p>}
          </PageHeader>
          <Tabs
            label="Class views"
            items={[
              { key: "stream", label: "Stream" },
              { key: "quizzes", label: "Quizzes", count: c.assignedTests.length },
              { key: "materials", label: "Materials", count: c.notes.length },
              { key: "discussions", label: "Discussions" },
              { key: "students", label: "Students", count: c.students.length },
              { key: "results", label: "Results" },
            ].map((t) => ({ label: t.label, count: t.count, href: t.key === "stream" ? base : `${base}?tab=${t.key}`, current: tab === t.key }))}
          />
          {tab === "quizzes" ? (
            <ClassQuizzes c={c} onChanged={classroom.reload} />
          ) : tab === "materials" ? (
            <ClassMaterials c={c} onChanged={classroom.reload} />
          ) : tab === "discussions" ? (
            <ClassDiscussions c={c} />
          ) : tab === "students" ? (
            <ClassStudents c={c} onChanged={classroom.reload} />
          ) : tab === "results" ? (
            <ClassResults classId={id} />
          ) : (
            <ClassStream classId={id} teacher>
              {(reload) => <AnnouncementForm classId={id} students={c.students} onPosted={reload} />}
            </ClassStream>
          )}
        </div>
      )}
    </Async>
  );
}
