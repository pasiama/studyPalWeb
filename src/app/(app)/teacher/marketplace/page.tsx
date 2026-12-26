"use client";

import { Store } from "lucide-react";
import { useState } from "react";
import { FileField, SelectField, TextArea } from "@/components/app/fields";
import { useAuth } from "@/components/app/auth-provider";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, Empty, PageHeader, SearchField, cardClass, selectClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { LEVELS, SUBJECTS, form } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Resource = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  subject: string;
  topic: string;
  level: string;
  price: number;
  fileUrl: string | null;
  teacherId: string;
  teacher: { name: string | null; school: string | null };
};
const TYPES = [
  { value: "NOTE", label: "Notes" },
  { value: "PDF", label: "Worksheet or paper" },
  { value: "VIDEO", label: "Video" },
  { value: "QUIZ", label: "Quiz" },
];
const typeName = (t: string) => TYPES.find((x) => x.value === t)?.label ?? "Resource";

export default function MarketplacePage() {
  const { user } = useAuth();
  const all = useApi<Resource[]>("/gov/marketplace/list");
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const share = <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setAdding(true)}>Share a resource</Button>;
  return (
    <div className="space-y-6">
      <PageHeader title="Marketplace" action={!!all.data?.length && share}>Teaching material shared by teachers on StudyPal.</PageHeader>
      {notice && <Notice tone="success">{notice}</Notice>}
      <Async of={all}>
        {(list) => {
          if (!list.length) return <Empty icon={Store} title="Nothing shared yet" action={share}>Be the first to share notes or a worksheet with other teachers.</Empty>;
          const term = search.trim().toLowerCase();
          const shown = list.filter((r) => (!subject || r.subject === subject) && `${r.title} ${r.topic} ${r.description ?? ""}`.toLowerCase().includes(term));
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-3">
                <SearchField label="Search resources" value={search} onChange={(e) => setSearch(e.target.value)} />
                <select aria-label="Subject" className={selectClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
                  <option value="">All subjects</option>
                  {[...new Set(list.map((r) => r.subject))].sort().map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              {shown.length ? (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {shown.map((r) => (
                    <li key={r.id} className={cn(cardClass, "flex flex-col gap-4")}>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm text-muted-foreground">{typeName(r.type)}, {r.subject}, {r.level}</p>
                        <p className="font-display text-lg font-semibold break-words">{r.title}</p>
                        {r.description && <p className="line-clamp-3 break-words">{r.description}</p>}
                        <p className="text-sm text-muted-foreground">{r.teacherId === user?.id ? "Shared by you" : [r.teacher.name, r.teacher.school].filter(Boolean).join(", ")}</p>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{r.price > 0 ? `GH₵${r.price}` : "Free"}</span>
                        {r.fileUrl ? (
                          <Button render={<a href={r.fileUrl} target="_blank" rel="noreferrer" />} nativeButton={false} variant="outline" className="h-10 rounded-xl px-4" aria-label={`Open ${r.title}`}>Open</Button>
                        ) : (
                          <span className="text-sm text-muted-foreground">Buying isn&apos;t open yet</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty icon={Store} title="Nothing matches">Try another word or subject.</Empty>
              )}
            </div>
          );
        }}
      </Async>
      <Modal open={adding} onClose={() => setAdding(false)} title="Share a resource" description="Every teacher and student on StudyPal can open it, free. Only share what you made or may give away.">
        <ShareForm
          onDone={() => {
            setAdding(false);
            setNotice("Your resource is shared.");
            all.reload();
          }}
        />
      </Modal>
    </div>
  );
}

function ShareForm({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("NOTE");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<(typeof LEVELS)[number] | null>(null);
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const { pending, error, send } = useSend();
  return (
    <form
      className="space-y-5"
      onSubmit={send(
        () => api("/gov/marketplace/upload", { method: "POST", body: form({ title: title.trim(), type, subject, topic: topic.trim(), level, description: description.trim(), price: "0", file: files[0] }) }),
        onDone,
      )}
    >
      <FileField label="File" files={files} onChange={setFiles} maxMb={50} />
      <TextField label="Title" required maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />
      <SelectField label="Kind" options={TYPES} value={type} onChange={(e) => setType(e.target.value)} />
      <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <TextField label="Topic" required value={topic} onChange={(e) => setTopic(e.target.value)} />
      <Choices label="Level" options={LEVELS} value={level} onToggle={setLevel} />
      <TextArea label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!files.length || !title.trim() || !subject || !topic.trim() || !level}>Share</SubmitButton>
    </form>
  );
}
