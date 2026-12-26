"use client";

import { useState } from "react";
import { AuthHeading } from "@/components/app/auth-heading";
import { useAuth } from "@/components/app/auth-provider";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { api, errorMessage } from "@/lib/app/client";
import type { User } from "@/lib/app/types";

const SUBJECTS = [
  "Mathematics", "English", "Integrated Science", "Social Studies", "ICT", "French", "RME", "Ga", "Twi",
  "Physics", "Chemistry", "Biology", "Elective Maths", "Economics", "Government", "History",
];
const QUALIFICATIONS = ["Diploma", "Degree", "Masters", "PhD", "Other"];
const EXPERIENCE = ["1-2 years", "3-5 years", "6-10 years", "10+ years"];
const BIO_LIMIT = 300;

const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);

export function TeacherSetup({ user }: { user: User }) {
  const { reload } = useAuth();
  const [fullName, setFullName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [school, setSchool] = useState(user.school ?? "");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [levels, setLevels] = useState<string[]>([]);
  const [qualification, setQualification] = useState<string | null>(null);
  const [experience, setExperience] = useState<string | null>(null);
  const [bio, setBio] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!subjects.length) return setError("Choose at least one subject.");
    if (!levels.length) return setError("Choose at least one level.");
    setPending(true);
    setError(null);
    try {
      await api("/teacher/setup", {
        method: "POST",
        body: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          school: school.trim(),
          subjects,
          levelsTaught: levels.join(","),
          qualification: qualification ?? "",
          yearsExperience: experience ?? "",
          bio: bio.trim(),
        },
      });
      await reload(); // Guard opens the teacher area once setupComplete is true
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-8">
      <AuthHeading title="Set up your teaching profile">Students and parents see this when they connect with you.</AuthHeading>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" autoComplete="name" minLength={3} required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <TextField label="Phone number" type="tel" autoComplete="tel" minLength={10} required value={phone} onChange={(e) => setPhone(e.target.value)} />
        <TextField label="School name" className="sm:col-span-2" required value={school} onChange={(e) => setSchool(e.target.value)} />
      </div>
      <Choices label="Subjects you teach" options={SUBJECTS} value={subjects} onToggle={(s) => setSubjects((l) => toggle(l, s))} />
      <Choices label="Levels you teach" options={["JHS", "SHS"]} value={levels} onToggle={(s) => setLevels((l) => toggle(l, s))} />
      <Choices label="Highest qualification (optional)" options={QUALIFICATIONS} value={qualification} onToggle={setQualification} />
      <Choices label="Teaching experience (optional)" options={EXPERIENCE} value={experience} onToggle={setExperience} />
      <div className="space-y-1.5">
        <label htmlFor="bio" className="block text-sm font-medium">
          Short bio (optional)
        </label>
        <textarea
          id="bio"
          rows={4}
          maxLength={BIO_LIMIT}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          aria-describedby="bio-count"
          className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <p id="bio-count" className="text-right text-sm text-muted-foreground tabular-nums">
          {bio.length}/{BIO_LIMIT}
        </p>
      </div>
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending}>Save profile</SubmitButton>
    </form>
  );
}
