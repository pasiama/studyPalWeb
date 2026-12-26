"use client";

import { BookOpen, LoaderCircle } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Confirm } from "@/components/app/confirm";
import { FileField, SelectField } from "@/components/app/fields";
import { Choices, Notice, SubmitButton } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, Empty, PageHeader, SearchField, selectClass } from "@/components/app/page";
import { QuestionEditor } from "@/components/app/teacher/question-editor";
import { QuestionCard, type SavedQuestion } from "@/components/app/teacher/quiz-questions";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { plural } from "@/lib/app/format";
import { LEVELS, type NewQuestion, QUESTION_TYPES, SUBJECTS, form } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";

type BankQuestion = SavedQuestion & { subject: string; level: string | null };
type Level = (typeof LEVELS)[number];
const PAGE = 20;

export default function QuestionBankPage() {
  const [subject, setSubject] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [dialog, setDialog] = useState<"write" | "pdf" | null>(null);
  const [removing, setRemoving] = useState<BankQuestion | null>(null);
  const [notice, setNotice] = useState("");
  const bank = useApi<BankQuestion[]>("/question-bank");
  const term = useDeferredValue(search).trim().toLowerCase();
  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setDialog("pdf")}>Add from a PDF</Button>
      <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setDialog("write")}>Write a question</Button>
    </div>
  );
  return (
    <div className="space-y-6">
      <PageHeader title="Question bank" action={!!bank.data?.length && actions}>Your own questions, ready to put in any quiz. Only you can see them.</PageHeader>
      {notice && <Notice tone="success">{notice}</Notice>}
      <Async of={bank}>
        {(all) => {
          if (!all.length) return <Empty icon={BookOpen} title="No questions yet" action={actions}>Take them from a PDF of an old paper, or write your own.</Empty>;
          const matches = all.filter((q) => (!subject || q.subject === subject) && (!type || q.type === type) && `${q.prompt} ${q.topic ?? ""}`.toLowerCase().includes(term));
          return (
            <div className="max-w-3xl space-y-5">
              <div className="flex flex-wrap gap-3">
                <SearchField label="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} />
                <select aria-label="Subject" className={selectClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
                  <option value="">All subjects</option>
                  {[...new Set(all.map((q) => q.subject))].sort().map((s) => <option key={s}>{s}</option>)}
                </select>
                <select aria-label="Kind" className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">All kinds</option>
                  {[...new Set(all.map((q) => q.type))].map((t) => <option key={t} value={t}>{QUESTION_TYPES[t] ?? t}</option>)}
                </select>
              </div>
              <p className="text-sm text-muted-foreground" aria-live="polite">{plural(matches.length, "question")}</p>
              <ul className="space-y-4">
                {matches.slice(0, shown).map((q) => (
                  <QuestionCard key={q.id} q={q}>
                    <div className="flex items-center justify-between gap-3 border-t pt-3">
                      <span className="text-sm text-muted-foreground">{[q.subject, q.level].filter(Boolean).join(", ")}</span>
                      <Button variant="ghost" className="h-9" onClick={() => setRemoving(q)}>Delete</Button>
                    </div>
                  </QuestionCard>
                ))}
              </ul>
              {matches.length > shown && <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => setShown(shown + PAGE)}>Show more</Button>}
            </div>
          );
        }}
      </Async>
      <Modal open={dialog === "write"} onClose={() => setDialog(null)} title="Write a question">
        <WriteForm onSaved={bank.reload} />
      </Modal>
      <Modal open={dialog === "pdf"} onClose={() => setDialog(null)} title="Add from a PDF" description="AI reads the paper and pulls out up to 30 questions for you to check.">
        <PdfForm
          onDone={(count) => {
            setDialog(null);
            setNotice(`${plural(count, "question")} added to your bank.`);
            bank.reload();
          }}
        />
      </Modal>
      <Confirm
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Delete this question?"
        description="Quizzes that already use it keep their copy."
        action="Delete question"
        run={() => api(`/question-bank/${removing!.id}`, { method: "DELETE" })}
        onDone={() => {
          setRemoving(null);
          bank.reload();
        }}
      />
    </div>
  );
}

const save = (questions: NewQuestion[], subject: string, level: string | null, pdfUrl?: string) =>
  api("/question-bank/save", { method: "POST", body: { questions, subject, level, pdfUrl } });

function SubjectAndLevel({ subject, level, onSubject, onLevel }: { subject: string; level: Level; onSubject: (s: string) => void; onLevel: (l: Level) => void }) {
  return (
    <>
      <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={subject} onChange={(e) => onSubject(e.target.value)} />
      <Choices label="Level" options={LEVELS} value={level} onToggle={onLevel} />
    </>
  );
}

function WriteForm({ onSaved }: { onSaved: () => void }) {
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState<Level>("JHS");
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-5">
      {saved && <Notice tone="success">Question saved. Write another, or close this when you&apos;re done.</Notice>}
      <SubjectAndLevel subject={subject} level={level} onSubject={setSubject} onLevel={setLevel} />
      {subject && (
        <QuestionEditor
          save={(q) => save([q], subject, level)}
          onSaved={() => {
            setSaved(true);
            onSaved();
          }}
        />
      )}
    </div>
  );
}

type Extracted = { pdfUrl: string; questions: (Partial<SavedQuestion> & { prompt: string; type: string })[] };

function PdfForm({ onDone }: { onDone: (count: number) => void }) {
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState<Level>("JHS");
  const [files, setFiles] = useState<File[]>([]);
  const [found, setFound] = useState<Extracted | null>(null);
  const { pending, error, send } = useSend();
  if (found) return <Review found={found} subject={subject} level={level} onDone={onDone} />;
  return (
    <form
      className="space-y-5"
      onSubmit={send(async () => {
        const { data } = await api<{ data: Extracted }>("/question-bank/extract", { method: "POST", body: form({ pdf: files[0], subject, level }) });
        setFound(data);
      }, () => {})}
    >
      <SubjectAndLevel subject={subject} level={level} onSubject={setSubject} onLevel={setLevel} />
      <FileField label="PDF" hint="It needs real text, not photos of pages. Only the first few pages are read." accept=".pdf" maxMb={20} files={files} onChange={setFiles} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!subject || !files.length}>{pending ? "Reading the paper" : "Find questions"}</SubmitButton>
      {pending && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" aria-hidden /> This can take up to a minute.</p>}
    </form>
  );
}

function Review({ found, subject, level, onDone }: { found: Extracted; subject: string; level: Level; onDone: (count: number) => void }) {
  const questions: SavedQuestion[] = found.questions.map((q, i) => ({
    ...q,
    id: String(i),
    marks: q.marks ?? 1,
    topic: q.topic ?? null,
    correctAnswer: q.correctAnswer ?? null,
    explanation: q.explanation ?? null,
    options: q.options ?? [],
  }));
  const [keep, setKeep] = useState(() => questions.map((q) => q.id));
  const { pending, error, send } = useSend();
  if (!questions.length) return <p>We couldn&apos;t find any questions in this PDF. Try a clearer copy.</p>;
  const chosen = (): NewQuestion[] =>
    questions
      .filter((q) => keep.includes(q.id))
      .map((q) => ({
        type: q.type,
        prompt: q.prompt,
        marks: q.marks,
        topic: q.topic ?? undefined,
        correctAnswer: q.correctAnswer ?? undefined,
        explanation: q.explanation ?? undefined,
        options: q.options.length ? q.options : undefined,
      }));
  return (
    <form className="space-y-5" onSubmit={send(() => save(chosen(), subject, level, found.pdfUrl), () => onDone(keep.length))}>
      <p>{plural(questions.length, "question")} found. AI worked out the answers, so check them. Untick any you don&apos;t want.</p>
      <ul className="max-h-[50dvh] space-y-4 overflow-y-auto">
        {questions.map((q, i) => (
          <QuestionCard key={q.id} q={q} n={i + 1}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 border-t pt-2">
              <input type="checkbox" className="size-4.5 accent-primary" checked={keep.includes(q.id)} onChange={(e) => setKeep(e.target.checked ? [...keep, q.id] : keep.filter((x) => x !== q.id))} />
              Keep question {i + 1}
            </label>
          </QuestionCard>
        ))}
      </ul>
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!keep.length}>{keep.length ? `Save ${plural(keep.length, "question")}` : "Save questions"}</SubmitButton>
    </form>
  );
}
