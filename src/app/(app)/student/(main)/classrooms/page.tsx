"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, Empty, PageHeader, cardClass, rowLinkClass } from "@/components/app/page";
import { Picture } from "@/components/app/picture";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { plural } from "@/lib/app/format";
import type { ClassroomSummary } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function ClassroomsPage() {
  const classes = useApi<ClassroomSummary[]>("/classrooms/list");
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const joinButton = <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setJoining(true)}>Join a class</Button>;

  return (
    <div className="space-y-6">
      <PageHeader title="Classrooms" action={!!classes.data?.length && joinButton} />
      {joined && <Notice tone="success">You&apos;ve joined the class.</Notice>}
      <Async of={classes}>
        {(all) =>
          all.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {all.map((c) => (
                <li key={c.id}>
                  <Link href={`/student/classrooms/${c.id}`} className={cn(cardClass, rowLinkClass, "block h-full overflow-hidden p-0")}>
                    {c.coverImage && <Picture src={c.coverImage} alt="" className="h-28 w-full object-cover" />}
                    <span className="block space-y-1 p-5">
                      <span className="block font-display text-lg font-semibold">{c.name}</span>
                      <span className="block text-sm text-muted-foreground">{c.subject}, {c.level}</span>
                      <span className="block text-sm text-muted-foreground">{c.teacher.name ?? "Teacher"}, {plural(c._count.students, "student")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={Users} title="You're not in a class yet" action={joinButton}>Ask your teacher for the class invite code.</Empty>
          )
        }
      </Async>
      <Modal open={joining} onClose={() => setJoining(false)} title="Join a class" description="Your teacher can give you the invite code.">
        <JoinForm
          onJoined={() => {
            setJoining(false);
            setJoined(true);
            classes.reload();
          }}
        />
      </Modal>
    </div>
  );
}

function JoinForm({ onJoined }: { onJoined: () => void }) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        setError("");
        try {
          await api("/classrooms/join", { method: "POST", body: { inviteCode: code.trim().toUpperCase() } });
          onJoined();
        } catch (err) {
          setError(errorMessage(err));
          setPending(false);
        }
      }}
    >
      <TextField label="Invite code" required autoFocus autoComplete="off" autoCapitalize="characters" value={code} error={error} onChange={(e) => setCode(e.target.value)} />
      <SubmitButton pending={pending} disabled={!code.trim()}>Join class</SubmitButton>
    </form>
  );
}
