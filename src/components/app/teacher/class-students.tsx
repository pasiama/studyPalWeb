"use client";

import { Check as Tick, ChevronRight, Copy, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, Empty, cardClass, selectClass } from "@/components/app/page";
import { Avatar } from "@/components/app/picture";
import { StudentPicker } from "@/components/app/teacher/student-picker";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { ago, plural } from "@/lib/app/format";
import type { Classroom } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Activity = {
  students: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    class: string | null;
    timeSpentMinutes: number;
    assignmentsCompleted: number;
    messagesSent: number;
    resourcesViewed: number;
    lastActive: string | null;
  }[];
};
type Linked = { id: string; name: string | null; class: string | null; school: string | null };
const PERIODS = [["week", "Last 7 days"], ["month", "Last month"], ["all", "All time"]] as const;

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 rounded-xl px-4"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          // Clipboard blocked: the text is on screen and can be selected.
        }
      }}
    >
      {copied ? <Tick aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}

export function ClassStudents({ c, onChanged }: { c: Classroom; onChanged: () => void }) {
  const [period, setPeriod] = useState("week");
  const activity = useApi<Activity>(`/classrooms/${c.id}/activity?period=${period}`);
  const [dialog, setDialog] = useState<"add" | "invite" | null>(null);
  const [notice, setNotice] = useState("");
  return (
    <div className="space-y-6">
      <div className={cn(cardClass, "flex flex-wrap items-center justify-between gap-4")}>
        <div>
          <p className="text-sm text-muted-foreground">Class code</p>
          <p className="font-display text-3xl font-bold tracking-wide select-all">{c.inviteCode}</p>
          <p className="text-sm text-muted-foreground">Students enter it under Classrooms, Join a class.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={c.inviteCode} label="Copy code" />
          <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setDialog("invite")}>Write an invite</Button>
          <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setDialog("add")}>Add students</Button>
        </div>
      </div>
      {notice && <Notice tone="success">{notice}</Notice>}
      {c.students.length ? (
        <div className="space-y-3">
          <select aria-label="Period" className={selectClass} value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <Async of={activity}>
            {({ students }) => (
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {students.map((s) => {
                  const did = [
                    s.timeSpentMinutes > 0 && `${plural(s.timeSpentMinutes, "minute")} in class`,
                    s.assignmentsCompleted > 0 && `${plural(s.assignmentsCompleted, "paper")} handed in`,
                    s.messagesSent > 0 && plural(s.messagesSent, "message"),
                    s.resourcesViewed > 0 && `${plural(s.resourcesViewed, "material")} opened`,
                  ].filter(Boolean);
                  return (
                    <li key={s.id}>
                      <Link href={`/teacher/students/${s.id}?class=${c.id}`} className="flex items-center gap-3 p-4 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5">
                        <Avatar name={s.name} src={s.avatarUrl} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{s.name ?? "Student"}</span>
                          <span className="block text-sm text-muted-foreground">{did.length ? did.join(", ") : "No activity in this time"}</span>
                        </span>
                        {s.lastActive && <span className="hidden shrink-0 text-sm text-muted-foreground sm:block">Last seen {ago(s.lastActive).toLowerCase()}</span>}
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Async>
        </div>
      ) : (
        <Empty icon={Users} title="Nobody has joined yet">Share the class code, or add students who are already linked to you.</Empty>
      )}
      <Modal open={dialog === "add"} onClose={() => setDialog(null)} title="Add students" description="Students who are linked to you and not in this class yet.">
        <AddForm
          classId={c.id}
          onInvite={() => setDialog("invite")}
          onDone={(n) => {
            setDialog(null);
            setNotice(`${plural(n, "student")} added.`);
            onChanged();
            activity.reload();
          }}
        />
      </Modal>
      <Modal open={dialog === "invite"} onClose={() => setDialog(null)} title="Write an invite" description="We'll write the message with the class code in it, and you send it yourself.">
        <InviteForm classId={c.id} />
      </Modal>
    </div>
  );
}

function AddForm({ classId, onDone, onInvite }: { classId: string; onDone: (count: number) => void; onInvite: () => void }) {
  const linked = useApi<Linked[]>(`/classrooms/${classId}/linked-students`);
  const [ids, setIds] = useState<string[]>([]);
  const { pending, error, send } = useSend();
  return (
    <Async of={linked} rows={2}>
      {(people) =>
        people.length ? (
          <form className="space-y-5" onSubmit={send(() => api(`/classrooms/${classId}/add-students`, { method: "POST", body: { studentIds: ids } }), () => onDone(ids.length))}>
            <StudentPicker label="Students" people={people.map((p) => ({ ...p, detail: [p.class, p.school].filter(Boolean).join(", ") }))} value={ids} onChange={setIds} />
            {error && <Notice>{error}</Notice>}
            <SubmitButton pending={pending} disabled={!ids.length}>{ids.length ? `Add ${plural(ids.length, "student")}` : "Add students"}</SubmitButton>
          </form>
        ) : (
          <div className="space-y-4">
            <p>Everyone linked to you is already in this class. Share the class code, or write an invite for someone new.</p>
            <Button className="h-11 w-full rounded-xl font-semibold" onClick={onInvite}>Write an invite</Button>
          </div>
        )
      }
    </Async>
  );
}

function InviteForm({ classId }: { classId: string }) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const { pending, error, send } = useSend();
  if (text)
    return (
      <div className="space-y-4">
        <p className="rounded-xl border bg-card p-4 break-words select-all">{text}</p>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={text} label="Copy message" />
          <Button render={<a href={`sms:${phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(text)}`} />} nativeButton={false} variant="outline" className="h-11 rounded-xl px-4">Open in Messages</Button>
        </div>
      </div>
    );
  return (
    <form
      className="space-y-5"
      onSubmit={send(async () => {
        const { data } = await api<{ data: { smsText: string } }>(`/classrooms/${classId}/invite`, { method: "POST", body: { phone: phone.trim(), name: name.trim() || undefined } });
        setText(data.smsText);
      }, () => {})}
    >
      <TextField label="Student's name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label="Student's phone number" type="tel" required minLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!phone.trim()}>Write invite</SubmitButton>
    </form>
  );
}
