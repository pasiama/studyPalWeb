"use client";

import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, PageHeader, Section, cardClass } from "@/components/app/page";
import { ProfilePhoto } from "@/components/app/profile-photo";
import { Security } from "@/components/app/security";
import { ConnectStudent } from "@/components/app/teacher/connect";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { EXPERIENCE, LEVELS, QUALIFICATIONS, SUBJECTS } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Profile = {
  fullName: string;
  phone: string;
  school: string | null;
  bio: string | null;
  qualification: string | null;
  yearsExperience: string | null;
  levelsTaught: string | null;
  subjects: string[];
};

export default function ProfilePage() {
  const { user, reload } = useAuth();
  const profile = useApi<Profile>("/teacher/profile");
  const [editing, setEditing] = useState(false);
  const [connect, setConnect] = useState<"invite" | "code" | null>(null);
  const [notice, setNotice] = useState("");
  if (!user) return null;
  return (
    <div className="space-y-8">
      <PageHeader title="Profile">Students and parents see this when they connect with you.</PageHeader>
      {notice && <Notice tone="success">{notice}</Notice>}
      <div className={cardClass}><ProfilePhoto user={user} onChanged={reload} /></div>
      <Async of={profile} notFound="We couldn't find your teaching details.">
        {(p) => (
          <>
            <Section title="Your details" action={<Button variant="outline" className="h-10 rounded-xl px-4" onClick={() => setEditing(true)}>Edit details</Button>}>
              <dl className={cn(cardClass, "grid gap-5 sm:grid-cols-2")}>
                {[
                  ["Name", p.fullName],
                  ["Email", user.email],
                  ["Phone", p.phone],
                  ["School", p.school],
                  ["Subjects", p.subjects.join(", ")],
                  ["Levels", p.levelsTaught?.split(",").join(" and ")],
                  ["Qualification", p.qualification],
                  ["Experience", p.yearsExperience],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="font-medium break-words">{value || "Not set"}</dd>
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <dt className="text-sm text-muted-foreground">Bio</dt>
                  <dd className="break-words whitespace-pre-line">{p.bio || "Not set"}</dd>
                </div>
              </dl>
            </Section>
            <Modal open={editing} onClose={() => setEditing(false)} title="Edit details">
              <EditForm
                p={p}
                onDone={() => {
                  setEditing(false);
                  setNotice("Your details are saved.");
                  profile.reload();
                  void reload();
                }}
              />
            </Modal>
          </>
        )}
      </Async>
      <Section title="Link with students">
        <p className="text-muted-foreground">Linked students can be added to your classes, and you can see how they&apos;re doing.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setConnect("invite")}>Invite a student</Button>
          <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setConnect("code")}>Enter a code</Button>
        </div>
      </Section>
      <Security />
      <ConnectStudent
        mode={connect}
        onClose={() => setConnect(null)}
        onDone={(message) => {
          setConnect(null);
          setNotice(message);
        }}
      />
    </div>
  );
}

const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);

function EditForm({ p, onDone }: { p: Profile; onDone: () => void }) {
  const [fullName, setName] = useState(p.fullName);
  const [phone, setPhone] = useState(p.phone);
  const [school, setSchool] = useState(p.school ?? "");
  const [subjects, setSubjects] = useState(p.subjects);
  const [levels, setLevels] = useState(p.levelsTaught?.split(",").filter(Boolean) ?? []);
  const [qualification, setQualification] = useState(p.qualification ?? "");
  const [yearsExperience, setExperience] = useState(p.yearsExperience ?? "");
  const [bio, setBio] = useState(p.bio ?? "");
  const { pending, error, send } = useSend();
  return (
    <form
      className="space-y-5"
      onSubmit={send(
        () =>
          api("/teacher/update", {
            method: "PATCH",
            body: { fullName: fullName.trim(), phone: phone.trim(), school: school.trim(), subjects, levelsTaught: levels.join(","), qualification, yearsExperience, bio: bio.trim() },
          }),
        onDone,
      )}
    >
      <TextField label="Full name" autoComplete="name" required minLength={3} value={fullName} onChange={(e) => setName(e.target.value)} />
      <TextField label="Phone number" type="tel" autoComplete="tel" required minLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} />
      <TextField label="School name" value={school} onChange={(e) => setSchool(e.target.value)} />
      <Choices label="Subjects you teach" options={[...new Set([...p.subjects, ...SUBJECTS])]} value={subjects} onToggle={(s) => setSubjects(toggle(subjects, s))} />
      <Choices label="Levels you teach" options={LEVELS as readonly string[]} value={levels} onToggle={(l) => setLevels(toggle(levels, l))} />
      <SelectField label="Highest qualification" placeholder="Not set" options={QUALIFICATIONS} value={qualification} onChange={(e) => setQualification(e.target.value)} />
      <SelectField label="Teaching experience" placeholder="Not set" options={EXPERIENCE} value={yearsExperience} onChange={(e) => setExperience(e.target.value)} />
      <TextArea label="Bio" rows={4} maxLength={300} hint={`${bio.length}/300`} value={bio} onChange={(e) => setBio(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!subjects.length || !levels.length}>Save details</SubmitButton>
    </form>
  );
}
