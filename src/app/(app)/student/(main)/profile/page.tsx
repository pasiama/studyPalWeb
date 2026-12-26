"use client";

import { useState } from "react";
import { type Academic, AcademicFields, academicComplete } from "@/components/app/academic-fields";
import { useAuth } from "@/components/app/auth-provider";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { PageHeader, Section, cardClass } from "@/components/app/page";
import { ProfilePhoto } from "@/components/app/profile-photo";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import type { LinkedTeacher, ParentInvite, User } from "@/lib/app/types";
import { cn } from "@/lib/utils";

type Dialog = { kind: "edit" | "parent" | "teacher" | "code" } | { kind: "remove"; path: string; name: string } | null;

export default function ProfilePage() {
  const { user, reload } = useAuth();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [resending, setResending] = useState<string | null>(null);
  if (!user) return null;

  const done = async (text: string) => {
    setDialog(null);
    setNotice({ tone: "success", text });
    await reload();
  };
  const open = (d: Dialog) => {
    setNotice(null);
    setDialog(d);
  };
  const resend = async (p: ParentInvite) => {
    setResending(p.id);
    setNotice(null);
    try {
      await api(`/auth/resend-invite/${p.id}`, { method: "POST" });
      setNotice({ tone: "success", text: `Invite sent to ${p.name} again.` });
    } catch (e) {
      setNotice({ tone: "error", text: errorMessage(e) });
    } finally {
      setResending(null);
    }
  };

  const details = [
    ["Email", user.email],
    ["Phone", user.phone],
    ["School", user.school],
    ["Class", user.class ?? user.level],
    ...(user.level === "SHS" ? [["Course", user.course]] : []),
  ];
  const parents = user.parents ?? [];
  const teachers = user.teachers ?? [];
  const small = "h-10 rounded-xl px-4";

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader title="Profile" />
      <div aria-live="polite">{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>

      <div className={cn(cardClass, "space-y-6")}>
        <ProfilePhoto user={user} onChanged={reload} />
        <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">{value || "Not added"}</dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" className={small} onClick={() => open({ kind: "edit" })}>Edit details</Button>
      </div>

      <Section title="Parents and guardians" action={<Button variant="outline" className={small} onClick={() => open({ kind: "parent" })}>Invite a parent</Button>}>
        {parents.length ? (
          <ul className="space-y-3">
            {parents.map((p) => (
              <li key={p.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-3")}>
                <div>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{p.role}, {p.phone}. {p.status === "linked" ? "Can see your results" : "Hasn't joined yet"}</p>
                </div>
                <div className="flex gap-2">
                  {p.status !== "linked" && (
                    <Button variant="outline" className={small} disabled={resending === p.id} onClick={() => void resend(p)}>Send again</Button>
                  )}
                  {p.status !== "linked" && (
                    <Button variant="ghost" className={small} aria-label={`Remove ${p.name}`} onClick={() => open({ kind: "remove", path: `/auth/parent/${p.id}`, name: p.name })}>Remove</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">Invite a parent so they can follow your progress. They get a text with a code.</p>
        )}
      </Section>

      <Section
        title="Teachers"
        action={
          <div className="flex gap-2">
            <Button variant="outline" className={small} onClick={() => open({ kind: "code" })}>Enter a code</Button>
            <Button variant="outline" className={small} onClick={() => open({ kind: "teacher" })}>Invite</Button>
          </div>
        }
      >
        {teachers.length ? (
          <ul className="space-y-3">
            {teachers.map((t: LinkedTeacher) => (
              <li key={t.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-3")}>
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-sm text-muted-foreground">{[t.subject, t.phone].filter(Boolean).join(", ")}</p>
                </div>
                <Button variant="ghost" className={small} aria-label={`Remove ${t.name}`} onClick={() => open({ kind: "remove", path: `/auth/teacher/${t.id}`, name: t.name })}>Remove</Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">Invite a teacher, or enter a code one has sent you. Linked teachers get your test results by text.</p>
        )}
      </Section>

      <Section title="Plan">
        <p className="text-muted-foreground">You&apos;re on the free plan. Paid plans aren&apos;t available yet.</p>
      </Section>

      <Modal open={dialog?.kind === "edit"} onClose={() => setDialog(null)} title="Edit details">
        <EditForm user={user} onDone={() => done("Your details are saved.")} />
      </Modal>
      <Modal open={dialog?.kind === "parent"} onClose={() => setDialog(null)} title="Invite a parent" description="We'll text them a code to link to your account.">
        <ParentForm onDone={(name) => done(`Invite sent to ${name}.`)} />
      </Modal>
      <Modal open={dialog?.kind === "teacher"} onClose={() => setDialog(null)} title="Invite a teacher" description="We'll text them a code. They'll show up here once they accept.">
        <PhoneForm onDone={() => done("Invite sent to your teacher.")} />
      </Modal>
      <Modal open={dialog?.kind === "code"} onClose={() => setDialog(null)} title="Enter a teacher's code" description="This links you to the teacher who sent it.">
        <CodeForm onDone={() => done("You're linked to your teacher.")} />
      </Modal>
      <Modal open={dialog?.kind === "remove"} onClose={() => setDialog(null)} title={`Remove ${dialog?.kind === "remove" ? dialog.name : ""}?`} description="You can invite them again later.">
        {dialog?.kind === "remove" && <RemoveForm path={dialog.path} onDone={() => done(`${dialog.name} removed.`)} />}
      </Modal>
    </div>
  );
}

/** Pending and error state for a dialog that sends one request. */
function useSend() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const send = (request: () => Promise<unknown>, onDone: () => void) => async (e?: React.FormEvent) => {
    e?.preventDefault();
    setPending(true);
    setError("");
    try {
      await request();
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };
  return { pending, error, send };
}

function EditForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [academic, setAcademic] = useState<Academic>({
    school: user.school ?? "",
    level: user.level === "JHS" || user.level === "SHS" ? user.level : null,
    class: user.class ?? null,
    course: user.course ?? null,
  });
  const { pending, error, send } = useSend();
  const save = send(
    () =>
      api("/auth/profile", {
        method: "PATCH",
        body: { name: name.trim(), phone: phone.trim(), ...academic, school: academic.school.trim(), course: academic.level === "SHS" ? academic.course : null },
      }),
    onDone,
  );
  return (
    <form className="space-y-5" onSubmit={save}>
      <TextField label="Full name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label="Phone number" type="tel" required autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <AcademicFields value={academic} onChange={setAcademic} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!name.trim() || !academicComplete(academic)}>Save details</SubmitButton>
    </form>
  );
}

function ParentForm({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"Mother" | "Father" | "Guardian">("Mother");
  const { pending, error, send } = useSend();
  return (
    <form
      className="space-y-5"
      onSubmit={send(() => api("/auth/add-parent", { method: "POST", body: { name: name.trim(), phone: phone.trim(), role } }), () => onDone(name.trim()))}
    >
      <TextField label="Their name" required value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label="Their phone number" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Choices label="They are my" options={["Mother", "Father", "Guardian"] as const} value={role} onToggle={setRole} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!name.trim() || !phone.trim()}>Send invite</SubmitButton>
    </form>
  );
}

function PhoneForm({ onDone }: { onDone: () => void }) {
  const [phone, setPhone] = useState("");
  const { pending, error, send } = useSend();
  return (
    <form className="space-y-5" onSubmit={send(() => api("/teacher/student-invite-teacher", { method: "POST", body: { teacherPhone: phone.trim() } }), onDone)}>
      <TextField label="Teacher's phone number" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!phone.trim()}>Send invite</SubmitButton>
    </form>
  );
}

function CodeForm({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const { pending, error, send } = useSend();
  return (
    <form className="space-y-5" onSubmit={send(() => api("/teacher/accept-invite", { method: "POST", body: { code: code.trim() } }), onDone)}>
      <TextField label="Code" required autoComplete="off" autoCapitalize="characters" value={code} error={error} onChange={(e) => setCode(e.target.value)} />
      <SubmitButton pending={pending} disabled={!code.trim()}>Link teacher</SubmitButton>
    </form>
  );
}

function RemoveForm({ path, onDone }: { path: string; onDone: () => void }) {
  const { pending, error, send } = useSend();
  return (
    <div className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <SubmitButton type="button" variant="destructive" className="hover:bg-destructive/20" pending={pending} onClick={() => void send(() => api(path, { method: "DELETE" }), onDone)()}>
        Remove
      </SubmitButton>
    </div>
  );
}
