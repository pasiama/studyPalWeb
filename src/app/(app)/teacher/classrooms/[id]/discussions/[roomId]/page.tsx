"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Discussion, type Room } from "@/components/app/discussion";
import { Notice } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async } from "@/components/app/page";
import { Avatar } from "@/components/app/picture";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { parseJson } from "@/lib/app/format";
import type { Classroom } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";

export default function DiscussionPage() {
  const { id, roomId } = useParams<{ id: string; roomId: string }>();
  const room = useApi<Room>(`/discussions/rooms/${roomId}`);
  const [managing, setManaging] = useState(false);
  return (
    <Async of={room} notFound="This discussion isn't one of yours.">
      {(r) => (
        <>
          <Discussion
            room={r}
            teacher
            back={{ href: `/teacher/classrooms/${id}?tab=discussions`, label: "Discussions" }}
            action={<Button variant="outline" className="h-10 rounded-xl px-4" onClick={() => setManaging(true)}>Manage</Button>}
          />
          <Modal open={managing} onClose={() => setManaging(false)} title="Manage discussion">
            <Manage classId={id} room={r} onChanged={room.reload} />
          </Modal>
        </>
      )}
    </Async>
  );
}

const STATES = {
  ACTIVE: { is: "Open. Students can read and write.", next: [["CLOSED", "Close to students"], ["ARCHIVED", "Archive"]] },
  CLOSED: { is: "Closed. Only you can read and write.", next: [["ACTIVE", "Open again"], ["ARCHIVED", "Archive"]] },
  ARCHIVED: { is: "Archived. Nobody can write here.", next: [["ACTIVE", "Open again"]] },
} as const;

function Manage({ classId, room, onChanged }: { classId: string; room: Room; onChanged: () => void }) {
  const classroom = useApi<Classroom>(`/classrooms/${classId}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = STATES[room.status as keyof typeof STATES] ?? STATES.ACTIVE;
  const only = parseJson<string[] | null>(room.participantIds, null);

  const run = async (path: string, body?: object) => {
    setBusy(true);
    setError("");
    try {
      await api(path, { method: "PATCH", body });
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <Notice>{error}</Notice>}
      <div className="space-y-3">
        <p>{state.is}</p>
        <div className="flex flex-wrap gap-2">
          {state.next.map(([status, label]) => (
            <Button key={status} variant="outline" className="h-10 rounded-xl px-4" disabled={busy} onClick={() => void run(`/discussions/rooms/${room.id}/status`, { status })}>{label}</Button>
          ))}
        </div>
      </div>
      <Async of={classroom} rows={2}>
        {(c) => (
          <div className="space-y-2">
            <h3 className="font-semibold">Students</h3>
            <p className="text-sm text-muted-foreground">A muted student can read but not write.</p>
            <ul className="max-h-72 divide-y overflow-y-auto">
              {c.students.filter((s) => !only || only.includes(s.studentId)).map(({ student: s }) => {
                const muted = room.participants.some((p) => p.userId === s.id && p.isMuted);
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2">
                    <Avatar name={s.name} src={s.avatarUrl} />
                    <span className="min-w-0 flex-1 truncate">{s.name ?? "Student"}</span>
                    <Button
                      variant="ghost"
                      className="h-10"
                      disabled={busy}
                      aria-label={`${muted ? "Unmute" : "Mute"} ${s.name ?? "student"}`}
                      onClick={() => void run(`/discussions/rooms/${room.id}/participants/${s.id}/mute`)}
                    >
                      {muted ? "Unmute" : "Mute"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Async>
    </div>
  );
}
