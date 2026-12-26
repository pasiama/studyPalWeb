"use client";

import { FileText, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FileField, SelectField } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, Empty, PageHeader, cardClass, rowLinkClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { shortDate } from "@/lib/app/format";
import { LEVELS, type PastPaper, SUBJECTS, form, isReading, paperStatus } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

export default function PastPapersPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const papers = useApi<PastPaper[], { data: PastPaper[]; total: number; limit: number }>(`/documents?page=${page}`);
  const [adding, setAdding] = useState(false);
  const pages = Math.ceil((papers.body?.total ?? 0) / (papers.body?.limit ?? 20));
  const reading = papers.data?.some(isReading);
  const { reload } = papers;
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(reload, 6000);
    return () => clearInterval(timer);
  }, [reading, reload]);
  const add = <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setAdding(true)}>Upload a paper</Button>;
  return (
    <div className="space-y-6">
      <PageHeader title="Past papers" action={!!papers.data?.length && add}>Turn a PDF of an old paper into a quiz. Scanned pages work too.</PageHeader>
      <Async of={papers}>
        {(all) =>
          all.length ? (
            <div className="space-y-5">
              <ul className="space-y-3">
                {all.map((d) => (
                  <li key={d.id}>
                    <Link href={`/teacher/past-papers/${d.id}`} className={cn(cardClass, rowLinkClass, "flex flex-wrap items-center justify-between gap-x-6 gap-y-1")}>
                      <span className="min-w-0">
                        <span className="block font-medium break-words">{d.title}</span>
                        <span className="block text-sm text-muted-foreground">{[d.subject, d.level, d.year, d.paper && `Paper ${d.paper}`].filter(Boolean).join(", ") || d.originalFilename}. Uploaded {shortDate(d.createdAt)}</span>
                      </span>
                      <span className={cn("flex items-center gap-2 text-sm font-medium", d.status === "FAILED" && "text-destructive")}>
                        {isReading(d) && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
                        {paperStatus(d)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <nav aria-label="Pages" className="flex items-center justify-between gap-3">
                  <Button variant="outline" className="h-10 rounded-xl px-4" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button>
                  <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
                  <Button variant="outline" className="h-10 rounded-xl px-4" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older</Button>
                </nav>
              )}
            </div>
          ) : (
            <Empty icon={FileText} title="No papers yet" action={add}>Upload a BECE or WASSCE paper and we&apos;ll pull out its questions.</Empty>
          )
        }
      </Async>
      <Modal open={adding} onClose={() => setAdding(false)} title="Upload a paper">
        <UploadForm onDone={(id) => router.push(`/teacher/past-papers/${id}`)} />
      </Modal>
    </div>
  );
}

function UploadForm({ onDone }: { onDone: (id: string) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState("");
  const [year, setYear] = useState("");
  const [paper, setPaper] = useState("");
  const { pending, error, send } = useSend();
  const submit = (e: React.FormEvent) => {
    let id = "";
    void send(
      async () => {
        id = (await api<{ data: { id: string } }>("/documents", { method: "POST", body: form({ pdf: files[0], title: title.trim(), subject, level, year, paper }) })).data.id;
      },
      () => onDone(id),
    )(e);
  };
  return (
    <form className="space-y-5" onSubmit={submit}>
      <FileField
        label="PDF"
        hint="Up to 20 MB."
        accept=".pdf"
        maxMb={20}
        files={files}
        onChange={(f) => {
          setFiles(f);
          if (f[0] && !title) setTitle(f[0].name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "));
        }}
      />
      <TextField label="Title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <div className="grid grid-cols-3 gap-3">
        <SelectField label="Level" required placeholder="Choose" options={LEVELS} value={level} onChange={(e) => setLevel(e.target.value)} />
        <TextField label="Year" type="number" inputMode="numeric" min={1990} max={2100} value={year} onChange={(e) => setYear(e.target.value)} />
        <SelectField label="Paper" placeholder="Any" options={["1", "2", "3"]} value={paper} onChange={(e) => setPaper(e.target.value)} />
      </div>
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!files.length || !title.trim() || !subject || !level}>{pending ? "Uploading" : "Upload paper"}</SubmitButton>
    </form>
  );
}
