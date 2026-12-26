"use client";

import { useState } from "react";
import { AcademicFields, type Academic, academicComplete, emptyAcademic } from "@/components/app/academic-fields";
import { AuthHeading } from "@/components/app/auth-heading";
import { useAuth } from "@/components/app/auth-provider";
import { StepBubbles } from "@/components/app/bubble";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import type { User } from "@/lib/app/types";

type Step = "profile" | "parent" | "teacher";
const RELATIONSHIPS = ["Mother", "Father", "Guardian"] as const;

export function StudentSetup({ user }: { user: User }) {
  const { reload } = useAuth();
  // Anyone who registered with their school details goes straight to linking people.
  const [steps] = useState<Step[]>(() =>
    user.name && user.level ? ["parent", "teacher"] : ["profile", "parent", "teacher"],
  );
  const [index, setIndex] = useState(0);
  const step = steps[index];

  const [name, setName] = useState(user.name ?? "");
  const [academic, setAcademic] = useState<Academic>(emptyAcademic);
  const [parent, setParent] = useState({ name: "", phone: "", role: "Mother" as (typeof RELATIONSHIPS)[number] });
  const [teacher, setTeacher] = useState({ name: "", phone: "", subject: "" });
  const [teacherInvited, setTeacherInvited] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  const next = () => {
    setError(null);
    setIndex((i) => i + 1);
  };

  // Once this is saved the profile reloads as complete and Guard opens the student area.
  const finish = async () => {
    await api("/auth/complete-setup", { method: "POST" });
    await reload();
  };

  const saveProfile = () =>
    run(async () => {
      await api("/auth/profile", {
        method: "PATCH",
        body: { ...academic, name: name.trim(), school: academic.school.trim() },
      });
      next();
    });

  const inviteParent = () =>
    run(async () => {
      await api("/auth/add-parent", {
        method: "POST",
        body: { name: parent.name.trim(), phone: parent.phone.trim(), role: parent.role },
      });
      next();
    });

  const inviteTeacher = () =>
    run(async () => {
      if (!teacherInvited) {
        await api("/auth/add-teacher", {
          method: "POST",
          body: { name: teacher.name.trim(), phone: teacher.phone.trim(), subject: teacher.subject.trim() },
        });
        // If finishing fails, a retry must not text the teacher twice.
        setTeacherInvited(true);
      }
      await finish();
    });

  const onSubmit = (action: () => void) => (e: React.FormEvent) => {
    e.preventDefault();
    action();
  };

  return (
    <div className="space-y-6">
      <StepBubbles step={index + 1} total={steps.length} />

      {step === "profile" && (
        <form className="space-y-6" onSubmit={onSubmit(saveProfile)}>
          <AuthHeading title="Tell us about you">So we show you the right subjects and papers.</AuthHeading>
          <TextField label="Full name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
          <AcademicFields value={academic} onChange={setAcademic} />
          {error && <Notice>{error}</Notice>}
          <SubmitButton pending={pending} disabled={!name.trim() || !academicComplete(academic)}>
            Save and continue
          </SubmitButton>
        </form>
      )}

      {step === "parent" && (
        <form className="space-y-6" onSubmit={onSubmit(inviteParent)}>
          <AuthHeading title="Invite a parent or guardian">
            We&apos;ll text them a code so they can follow your results.
          </AuthHeading>
          <div className="space-y-4">
            <TextField
              label="Their name"
              placeholder="Ama Mensah"
              required
              value={parent.name}
              onChange={(e) => setParent((p) => ({ ...p, name: e.target.value }))}
            />
            <TextField
              label="Their phone number"
              type="tel"
              placeholder="0244123456"
              minLength={10}
              required
              value={parent.phone}
              onChange={(e) => setParent((p) => ({ ...p, phone: e.target.value }))}
            />
            <Choices
              label="They are my"
              options={RELATIONSHIPS}
              value={parent.role}
              onToggle={(role) => setParent((p) => ({ ...p, role }))}
            />
          </div>
          {error && <Notice>{error}</Notice>}
          <Actions pending={pending} onSkip={next} submit="Send invite" />
        </form>
      )}

      {step === "teacher" && (
        <form className="space-y-6" onSubmit={onSubmit(inviteTeacher)}>
          <AuthHeading title="Invite a teacher">
            We&apos;ll text them a code so they can see your practice scores.
          </AuthHeading>
          <div className="space-y-4">
            <TextField
              label="Their name"
              placeholder="Mr. Appiah"
              required
              value={teacher.name}
              onChange={(e) => setTeacher((t) => ({ ...t, name: e.target.value }))}
            />
            <TextField
              label="Subject they teach"
              placeholder="Mathematics"
              required
              value={teacher.subject}
              onChange={(e) => setTeacher((t) => ({ ...t, subject: e.target.value }))}
            />
            <TextField
              label="Their phone number"
              type="tel"
              placeholder="0244123456"
              minLength={10}
              required
              value={teacher.phone}
              onChange={(e) => setTeacher((t) => ({ ...t, phone: e.target.value }))}
            />
          </div>
          {error && <Notice>{error}</Notice>}
          <Actions pending={pending} onSkip={() => void run(finish)} submit="Send invite and finish" />
        </form>
      )}
    </div>
  );
}

function Actions({ pending, onSkip, submit }: { pending: boolean; onSkip: () => void; submit: string }) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      <Button type="button" variant="outline" disabled={pending} onClick={onSkip} className="h-11 rounded-xl px-6 text-base">
        Skip for now
      </Button>
      <SubmitButton pending={pending} className="sm:flex-1">
        {submit}
      </SubmitButton>
    </div>
  );
}
