"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import { FileField, TextArea } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Empty, cardClass } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { shortDate } from "@/lib/app/format";
import { type ClassNote, type Classroom, fileKind, form } from "@/lib/app/teacher";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

export function ClassMaterials({ c, onChanged }: { c: Classroom; onChanged: () => void }) {
  const [adding, setAdding] = useState(false);
  const [reading, setReading] = useState<ClassNote | null>(null);
  const [notice, setNotice] = useState("");
  const add = <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setAdding(true)}>Add material</Button>;
  return (
    <div className="space-y-5">
      {notice && <Notice tone="success">{notice}</Notice>}
      {c.notes.length ? (
        <>
          {add}
          <ul className="space-y-3">
            {c.notes.map((n) => (
              <li key={n.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-4")}>
                <div className="min-w-0">
                  <p className="font-medium break-words">{n.title}</p>
                  <p className="text-sm text-muted-foreground">{n.fileUrl ? fileKind(n.fileUrl) : "Note"}, {shortDate(n.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {n.content && <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => setReading(n)}>Read</Button>}
                  {n.fileUrl && (
                    <Button render={<a href={n.fileUrl} target="_blank" rel="noreferrer" />} nativeButton={false} variant="outline" className="h-11 rounded-xl px-5">Open file</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty icon={FileText} title="No materials yet" action={add}>Share notes, worksheets or pictures with the class.</Empty>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add material" description="Everyone in the class can open it.">
        <AddForm
          classId={c.id}
          onDone={() => {
            setAdding(false);
            setNotice("Material added.");
            onChanged();
          }}
        />
      </Modal>
      <Modal open={!!reading} onClose={() => setReading(null)} title={reading?.title ?? ""}>
        <RichText text={reading?.content} />
      </Modal>
    </div>
  );
}

function AddForm({ classId, onDone }: { classId: string; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const { pending, error, send } = useSend();
  return (
    <form
      className="space-y-5"
      onSubmit={send(() => api(`/classrooms/${classId}/notes`, { method: "POST", body: form({ title: title.trim(), content: content.trim(), file: files[0] }) }), onDone)}
    >
      <TextField label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label="Note" hint="Write the note here, attach a file, or do both." rows={4} value={content} onChange={(e) => setContent(e.target.value)} />
      <FileField label="File" files={files} onChange={setFiles} maxMb={50} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!title.trim() || (!content.trim() && !files.length)}>Add to class</SubmitButton>
    </form>
  );
}
