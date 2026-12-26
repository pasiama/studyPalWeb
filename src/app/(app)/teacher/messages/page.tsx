"use client";

import { Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { SelectField, TextArea } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Notifications } from "@/components/app/notifications";
import { Async, Empty, PageHeader, Tabs, cardClass } from "@/components/app/page";
import { Announce } from "@/components/app/teacher/announce";
import { StudentPicker } from "@/components/app/teacher/student-picker";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { ago, plural } from "@/lib/app/format";
import type { ClassSummary, Classroom } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Sent = { id: string; subject: string | null; content: string; fileUrl: string | null; fileName: string | null; createdAt: string; recipients: { id: string }[]; _count: { recipients: number } };

export default function MessagesPage() {
  const alerts = useSearchParams().get("tab") === "notifications";
  const sent = useApi<Sent[]>("/stream/messages/inbox");
  const [writing, setWriting] = useState(false);
  const [announcing, setAnnouncing] = useState(false);
  const [notice, setNotice] = useState("");
  const write = <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setWriting(true)}>Write a message</Button>;
  return (
    <div className="space-y-6">
      <PageHeader title="Messages" action={<div className="flex flex-wrap gap-2">{write}<Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setAnnouncing(true)}>Announce to classes</Button></div>}>Students read these under Messages on the StudyPal website. To write to a parent, open the student&apos;s page.</PageHeader>
      <Tabs label="Message lists" items={[{ label: "Sent", href: "/teacher/messages", current: !alerts }, { label: "Notifications", href: "/teacher/messages?tab=notifications", current: alerts }]} />
      {notice && <Notice tone="success">{notice}</Notice>}
      {alerts ? (
        <Notifications />
      ) : (
        <Async of={sent}>
          {(all) =>
            all.length ? (
              <ul className="max-w-3xl space-y-3">
                {all.map((m) => (
                  <li key={m.id} className={cn(cardClass, "space-y-2")}>
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="min-w-0 font-semibold break-words">{m.subject || "No subject"}</p>
                      <p className="shrink-0 text-sm text-muted-foreground">{ago(m.createdAt)}</p>
                    </div>
                    {m.content && <p className="break-words whitespace-pre-line">{m.content}</p>}
                    {m.fileUrl && <a href={m.fileUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-ink underline underline-offset-4">{m.fileName ?? "Open file"}</a>}
                    <p className="text-sm text-muted-foreground">To {plural(m._count.recipients, "student")}, read by {m.recipients.length}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Mail} title="No messages sent yet" action={write}>Write to one student, a few, or a whole class.</Empty>
            )
          }
        </Async>
      )}
      <Modal open={announcing} onClose={() => setAnnouncing(false)} title="Announce to classes" description="Everyone in the classes you choose will see it.">
        <Announce onDone={(said) => { setAnnouncing(false); setNotice(said); }} />
      </Modal>
      <Modal open={writing} onClose={() => setWriting(false)} title="Write a message">
        <Compose
          onDone={(count) => {
            setWriting(false);
            setNotice(`Message sent to ${plural(count, "student")}.`);
            sent.reload();
          }}
        />
      </Modal>
    </div>
  );
}

function Compose({ onDone }: { onDone: (count: number) => void }) {
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  const [classId, setClass] = useState("");
  const chosen = classId || (classes.data?.length === 1 ? classes.data[0].id : "");
  const classroom = useApi<Classroom>(chosen ? `/classrooms/${chosen}` : null);
  const [picked, setPicked] = useState<{ classId: string; ids: string[] } | null>(null);
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const { pending, error, send } = useSend();
  const people = classroom.data?.students.map((s) => s.student) ?? [];
  // The whole class to begin with, and again whenever the class changes.
  const to = picked?.classId === chosen ? picked.ids : people.map((p) => p.id);
  return (
    <Async of={classes} rows={2}>
      {(all) =>
        all.length ? (
          <form
            className="space-y-5"
            onSubmit={send(
              () =>
                api("/stream/messages", {
                  method: "POST",
                  body: { classroomId: chosen, recipientIds: to, subject: subject.trim() || undefined, content: content.trim(), scope: to.length === people.length ? "CLASSROOM" : "DIRECT" },
                }),
              () => onDone(to.length),
            )}
          >
            <SelectField label="Class" required placeholder="Choose a class" options={all.map((c) => ({ value: c.id, label: c.name }))} value={chosen} onChange={(e) => setClass(e.target.value)} />
            {chosen && classroom.data && (people.length ? <StudentPicker label="To" people={people} value={to} onChange={(ids) => setPicked({ classId: chosen, ids })} /> : <p className="text-muted-foreground">Nobody has joined this class yet.</p>)}
            <TextField label="Subject (optional)" maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
            <TextArea label="Message" required rows={4} value={content} onChange={(e) => setContent(e.target.value)} />
            {error && <Notice>{error}</Notice>}
            <SubmitButton pending={pending} disabled={!content.trim() || !to.length}>{to.length ? `Send to ${plural(to.length, "student")}` : "Send"}</SubmitButton>
          </form>
        ) : (
          <p>Create a class first. You can write to students once they&apos;ve joined it.</p>
        )
      }
    </Async>
  );
}
