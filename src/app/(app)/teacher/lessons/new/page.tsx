"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileField, SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { PageHeader } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { type ClassSummary, LEVELS, SUBJECTS, form } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";

type Link = { title: string; url: string };

export default function NewLessonPage() {
  const router = useRouter();
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<(typeof LEVELS)[number] | null>(null);
  const [description, setDescription] = useState("");
  const [classroomId, setClass] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const { pending, error, send } = useSend();

  const submit = (e: React.FormEvent) => {
    let id = "";
    const kept = links.filter((l) => l.url.trim()).map((l) => ({ url: l.url.trim(), title: l.title.trim() || l.url.trim() }));
    void send(
      async () => {
        const { data } = await api<{ data: { id: string } }>("/lessons/create", {
          method: "POST",
          body: form({ title: title.trim(), subject, topic: topic.trim(), level, description: description.trim(), classroomId, files, links: kept.length ? JSON.stringify(kept) : undefined }),
        });
        id = data.id;
      },
      () => router.replace(`/teacher/lessons/${id}`),
    )(e);
  };

  return (
    <div className="max-w-2xl space-y-8">
      <PageHeader title="Create a lesson" back={{ href: "/teacher/lessons", label: "All lessons" }} />
      <form className="space-y-6" onSubmit={submit}>
        <TextField label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={subject} onChange={(e) => setSubject(e.target.value)} />
        <TextField label="Topic" required value={topic} onChange={(e) => setTopic(e.target.value)} />
        <Choices label="Level" options={LEVELS} value={level} onToggle={setLevel} />
        <TextArea label="Description (optional)" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        {!!classes.data?.length && (
          <SelectField label="Class (optional)" placeholder="No class" options={classes.data.map((c) => ({ value: c.id, label: c.name }))} value={classroomId} onChange={(e) => setClass(e.target.value)} />
        )}
        <FileField label="Files" hint="PDF, audio or video. Up to 5 files, 50 MB each." accept=".pdf,audio/*,video/*" max={5} maxMb={50} files={files} onChange={setFiles} />
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Links</legend>
          {links.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <TextField label="Web address" type="url" placeholder="https://" className="max-sm:col-span-2" value={l.url} onChange={(e) => setLinks(links.map((x, n) => (n === i ? { ...x, url: e.target.value } : x)))} />
              <TextField label="Name" value={l.title} onChange={(e) => setLinks(links.map((x, n) => (n === i ? { ...x, title: e.target.value } : x)))} />
              <Button type="button" variant="ghost" size="icon-lg" className="size-11" aria-label="Remove link" onClick={() => setLinks(links.filter((_, n) => n !== i))}><X aria-hidden /></Button>
            </div>
          ))}
          <Button type="button" variant="outline" className="h-11 rounded-xl px-4" onClick={() => setLinks([...links, { title: "", url: "" }])}>Add a link</Button>
        </fieldset>
        {error && <Notice>{error}</Notice>}
        <SubmitButton pending={pending} disabled={!title.trim() || !subject || !topic.trim() || !level} className="sm:w-auto sm:px-8">{pending && files.length ? "Uploading" : "Create lesson"}</SubmitButton>
      </form>
    </div>
  );
}
