"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileField, SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { PageHeader } from "@/components/app/page";
import { api } from "@/lib/app/client";
import { LEVELS, SUBJECTS, form } from "@/lib/app/teacher";
import { useSend } from "@/lib/app/use-send";

/** The Ghanaian school year now under way, and the next one. */
function schoolYears() {
  const now = new Date();
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return [start, start + 1].map((y) => `${y}/${y + 1}`);
}

export default function NewClassPage() {
  const router = useRouter();
  const [years] = useState(schoolYears);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState<(typeof LEVELS)[number] | null>(null);
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [academicYear, setYear] = useState(years[0]);
  const [cover, setCover] = useState<File[]>([]);
  const { pending, error, send } = useSend();

  const submit = (e: React.FormEvent) => {
    let id = "";
    void send(
      async () => {
        const coverImage = cover[0] ? (await api<{ url: string }>("/classrooms/upload-cover", { method: "POST", body: form({ image: cover[0] }) })).url : undefined;
        const { data } = await api<{ data: { id: string } }>("/classrooms/create", {
          method: "POST",
          body: { name: name.trim(), subject, level, academicYear, coverImage, topic: topic.trim() || undefined, description: description.trim() || undefined },
        });
        id = data.id;
      },
      () => router.replace(`/teacher/classrooms/${id}?tab=students`),
    )(e);
  };

  return (
    <div className="max-w-2xl space-y-8">
      <PageHeader title="Create a class" back={{ href: "/teacher/classrooms", label: "All classes" }}>You&apos;ll get a code for your students to join with.</PageHeader>
      <form className="space-y-6" onSubmit={submit}>
        <TextField label="Class name" placeholder="JHS 3 Gold Mathematics" required minLength={3} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Choices label="Level" options={LEVELS} value={level} onToggle={setLevel} />
        <SelectField label="School year" options={years} value={academicYear} onChange={(e) => setYear(e.target.value)} />
        <TextField label="Topic (optional)" hint="If the class covers one topic only." maxLength={120} value={topic} onChange={(e) => setTopic(e.target.value)} />
        <TextArea label="Description (optional)" hint="Students see this at the top of the class." maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        <FileField label="Cover picture (optional)" accept="image/*" maxMb={5} files={cover} onChange={setCover} />
        {error && <Notice>{error}</Notice>}
        <SubmitButton pending={pending} disabled={!name.trim() || !subject || !level} className="sm:w-auto sm:px-8">Create class</SubmitButton>
      </form>
    </div>
  );
}
