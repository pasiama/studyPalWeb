"use client";

import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Check, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, Empty, cardClass, rowLinkClass } from "@/components/app/page";
import { StudentPicker } from "@/components/app/teacher/student-picker";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { ago, plural } from "@/lib/app/format";
import type { Classroom } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type RoomRow = {
  id: string;
  title: string;
  description: string | null;
  status: "ACTIVE" | "CLOSED" | "ARCHIVED";
  participantIds: string | null;
  messages: { content: string; senderName: string; createdAt: string }[];
  _count: { messages: number };
};
const SHOW = { Open: "ACTIVE", Closed: "CLOSED", Archived: "ARCHIVED" } as const;

export function ClassDiscussions({ c }: { c: Classroom }) {
  const rooms = useApi<RoomRow[]>(`/discussions/classrooms/${c.id}/rooms`);
  const [adding, setAdding] = useState(false);
  const [show, setShow] = useState<keyof typeof SHOW>("Open");
  const start = <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setAdding(true)}>Start a discussion</Button>;
  return (
    <Async of={rooms}>
      {(all) => {
        const shown = all.filter((r) => r.status === SHOW[show]);
        return (
          <div className="space-y-5">
            {all.length ? (
              <>
                {start}
                {all.some((r) => r.status !== "ACTIVE") && <Choices label="Show" options={Object.keys(SHOW) as (keyof typeof SHOW)[]} value={show} onToggle={setShow} />}
                {shown.length ? (
                  <ul className="space-y-3">
                    {shown.map((r) => (
                      <li key={r.id}>
                        <Link href={`/teacher/classrooms/${c.id}/discussions/${r.id}`} className={cn(cardClass, rowLinkClass, "block space-y-1")}>
                          <span className="block font-display text-lg font-semibold">{r.title}</span>
                          {r.description && <span className="block text-sm">{r.description}</span>}
                          <span className="block truncate text-sm text-muted-foreground">
                            {r.participantIds && "Some students only. "}
                            {r.messages[0]
                              ? `${plural(r._count.messages, "message")}. ${r.messages[0].senderName}: ${r.messages[0].content || "sent a file"}, ${ago(r.messages[0].createdAt)}`
                              : "No messages yet"}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">No {show.toLowerCase()} discussions.</p>
                )}
              </>
            ) : (
              <Empty icon={MessagesSquare} title="No discussions yet" action={start}>Open one for questions before a test, or for a group working together.</Empty>
            )}
            <Modal open={adding} onClose={() => setAdding(false)} title="Start a discussion">
              <NewRoom
                c={c}
                onDone={() => {
                  setAdding(false);
                  setShow("Open");
                  rooms.reload();
                }}
              />
            </Modal>
          </div>
        );
      }}
    </Async>
  );
}

function NewRoom({ c, onDone }: { c: Classroom; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [who, setWho] = useState<"The whole class" | "Some students">("The whole class");
  const [ids, setIds] = useState<string[]>([]);
  const [allowFiles, setFiles] = useState(true);
  const [allowReactions, setReactions] = useState(true);
  const { pending, error, send } = useSend();
  const group = who === "Some students";
  return (
    <form
      className="space-y-5"
      onSubmit={send(
        () =>
          api("/discussions/rooms", {
            method: "POST",
            body: {
              classroomId: c.id,
              title: title.trim(),
              description: description.trim() || undefined,
              type: group ? "STUDENT_GROUP" : "CLASSROOM_WIDE",
              participantIds: group ? ids : undefined,
              allowFiles,
              allowReactions,
            },
          }),
        onDone,
      )}
    >
      <TextField label="Title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label="What it's about (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
      <Choices label="Who can join" options={["The whole class", "Some students"] as const} value={who} onToggle={setWho} />
      {group && <StudentPicker label="Students" people={c.students.map((s) => s.student)} value={ids} onChange={setIds} />}
      <div>
        <Check label="Students can share files" checked={allowFiles} onChange={setFiles} />
        <Check label="Students can react to messages" checked={allowReactions} onChange={setReactions} />
      </div>
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!title.trim() || (group && !ids.length)}>Start discussion</SubmitButton>
    </form>
  );
}
