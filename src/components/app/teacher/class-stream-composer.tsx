"use client";

import { useState } from "react";
import { TextArea } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { cardClass } from "@/components/app/page";
import { StudentPicker } from "@/components/app/teacher/student-picker";
import { api } from "@/lib/app/client";
import { plural } from "@/lib/app/format";
import type { ClassStudent } from "@/lib/app/teacher";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

export function AnnouncementForm({ classId, students, onPosted }: { classId: string; students: ClassStudent[]; onPosted: () => void }) {
  // A new key clears the form after each post.
  const [round, setRound] = useState(0);
  const [sent, setSent] = useState("");
  return (
    <>
      {sent && <Notice tone="success">{sent}</Notice>}
      <Form
        key={round}
        classId={classId}
        students={students}
        onDone={(count) => {
          setSent(count ? `Announcement sent to ${plural(count, "student")}.` : "Announcement posted. Students who join later will see it too.");
          setRound(round + 1);
          onPosted();
        }}
      />
    </>
  );
}

function Form({ classId, students, onDone }: { classId: string; students: ClassStudent[]; onDone: (count: number) => void }) {
  const all = students.map((s) => s.studentId);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [to, setTo] = useState(all);
  const { pending, error, send } = useSend();
  const everyone = to.length === all.length;
  return (
    <form
      className={cn(cardClass, "space-y-4")}
      onSubmit={send(
        () =>
          api(`/classrooms/${classId}/announcements`, {
            method: "POST",
            body: { title: title.trim() || undefined, content: content.trim(), recipients: everyone ? null : to },
          }),
        () => onDone(to.length),
      )}
    >
      <TextArea label="Announcement" placeholder="Tell your class something" required value={content} onChange={(e) => setContent(e.target.value)} />
      {content && (
        <>
          <TextField label="Title (optional)" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          {all.length > 1 && <StudentPicker people={students.map((s) => s.student)} value={to} onChange={setTo} />}
        </>
      )}
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!content.trim() || (all.length > 0 && !to.length)} className="sm:w-auto sm:px-6">
        {everyone ? "Post to the class" : `Send to ${plural(to.length, "student")}`}
      </SubmitButton>
    </form>
  );
}
