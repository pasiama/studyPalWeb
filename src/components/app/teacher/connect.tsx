"use client";

import { useState } from "react";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { api } from "@/lib/app/client";
import { useSend } from "@/lib/app/use-send";

/** The two ways a teacher and a student get linked: a code sent by text, or a code the student hands over. */
export function ConnectStudent({ mode, onClose, onDone }: { mode: "invite" | "code" | null; onClose: () => void; onDone: (message: string) => void }) {
  return (
    <>
      <Modal open={mode === "invite"} onClose={onClose} title="Invite a student" description="We'll text them a code that links them to you. It works for 3 days.">
        <InviteForm onDone={(phone) => onDone(`Invite sent to ${phone}.`)} />
      </Modal>
      <Modal open={mode === "code"} onClose={onClose} title="Enter a student's code" description="A student who invited you got this code to share. It links them to you.">
        <CodeForm onDone={(name) => onDone(`${name} is linked to you. You can now add them to a class.`)} />
      </Modal>
    </>
  );
}

function InviteForm({ onDone }: { onDone: (phone: string) => void }) {
  const [phone, setPhone] = useState("");
  const { pending, error, send } = useSend();
  return (
    <form className="space-y-5" onSubmit={send(() => api("/teacher/invite", { method: "POST", body: { studentPhone: phone.trim() } }), () => onDone(phone.trim()))}>
      <TextField label="Student's phone number" type="tel" required minLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!phone.trim()}>Send invite</SubmitButton>
    </form>
  );
}

function CodeForm({ onDone }: { onDone: (name: string) => void }) {
  const [code, setCode] = useState("");
  const { pending, error, send } = useSend();
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        let student: string | null = null;
        void send(
          async () => {
            const { data } = await api<{ data: { student: { name: string | null } } }>("/teacher/teacher-accept-student", { method: "POST", body: { code: code.trim() } });
            student = data.student.name;
          },
          () => onDone(student ?? "Your student"),
        )(e);
      }}
    >
      <TextField label="Code" required autoComplete="off" autoCapitalize="characters" value={code} error={error} onChange={(e) => setCode(e.target.value)} />
      <SubmitButton pending={pending} disabled={!code.trim()}>Link student</SubmitButton>
    </form>
  );
}
