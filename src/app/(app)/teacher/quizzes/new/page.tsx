"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FileField, SelectField } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Async, PageHeader, cardClass, selectClass } from "@/components/app/page";
import { TopicPicker } from "@/components/app/teacher/topic-picker";
import { Button } from "@/components/ui/button";
import { ApiError, api, errorMessage } from "@/lib/app/client";
import { plural } from "@/lib/app/format";
import { waitForQuestions } from "@/lib/app/generation";
import { type ClassSummary, LEVELS, SUBJECTS, form } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const SOURCES = [
  { key: "manual", title: "Write them myself", detail: "Or pick from your question bank." },
  { key: "topics", title: "AI, from topics", detail: "Choose topics and AI drafts the questions." },
  { key: "document", title: "AI, from a document", detail: "Upload your notes as PDF or Word." },
  { key: "notes", title: "AI, from StudyPal notes", detail: "Uses the lesson notes in the library." },
] as const;
type Source = (typeof SOURCES)[number]["key"];

const TYPES = [
  { value: "MIXED", label: "Multiple choice and essays" },
  { value: "MCQ", label: "Multiple choice" },
  { value: "TRUE_FALSE", label: "True or false" },
  { value: "FILL_GAP", label: "Fill in the gap" },
  { value: "SCQ", label: "Short answer" },
  { value: "ESSAY", label: "Essays" },
];
const DIFFICULTY = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
  { value: "EXAM_STANDARD", label: "BECE or WASSCE standard" },
];
const MARKING = [
  { value: "HYBRID", label: "AI suggests a mark and I confirm it" },
  { value: "TEACHER_REVIEW", label: "I mark them myself" },
  { value: "AI_AUTO", label: "AI marks them right away" },
];

type Doc = { id: string; name: string; topics: string[] };

export default function NewQuizPage() {
  const router = useRouter();
  const forClass = useSearchParams().get("class");
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState<(typeof LEVELS)[number] | null>(null);
  const [duration, setDuration] = useState("30");
  const [category, setCategory] = useState<"Quiz" | "Test or exam">("Quiz");
  const [marking, setMarking] = useState("HYBRID");
  const [classIds, setClassIds] = useState<string[] | null>(null);
  const [source, setSource] = useState<Source>("manual");
  const [topics, setTopics] = useState<string[]>([]);
  const [slugs, setSlugs] = useState<string[]>([]);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [type, setType] = useState("MCQ");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [count, setCount] = useState("10");
  const [marks, setMarks] = useState("1");
  const [stage, setStage] = useState<"" | "saving" | "writing">("");
  const [error, setError] = useState("");
  const leaving = useRef<AbortController | null>(null);
  useEffect(() => () => leaving.current?.abort(), []);

  // Arriving from a class fills in what the class already says, until the teacher changes it.
  const from = classes.data?.find((c) => c.id === forClass);
  const chosenSubject = subject || (from && SUBJECTS.includes(from.subject) ? from.subject : "");
  const chosenLevel = level ?? (from?.level === "JHS" || from?.level === "SHS" ? from.level : null);
  const chosenClasses = classIds ?? (from ? [from.id] : []);
  const ai = source !== "manual";
  const ready =
    title.trim().length >= 3 && chosenSubject && chosenLevel && (source === "manual" || (source === "topics" ? topics.length > 0 : source === "document" ? doc : slugs.length > 0));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const ctl = new AbortController();
    leaving.current = ctl;
    setStage("saving");
    setError("");
    let id = "";
    try {
      const { data } = await api<{ data: { id: string } }>("/quizzes", {
        method: "POST",
        body: {
          title: title.trim(),
          subject: chosenSubject,
          level: chosenLevel,
          duration: Number(duration),
          category: category === "Quiz" ? "quiz" : "assessment",
          essayGradingMode: marking,
          classroomIds: chosenClasses,
          type: ai ? type : "MIXED",
          difficulty,
          sourceType: source === "manual" ? "MANUAL" : source === "document" ? "DOCUMENT" : source === "notes" ? "TEXTBOOK" : "AI_GENERATED",
          topics: topics.length ? topics : undefined,
          questionCount: ai ? Number(count) : undefined,
        },
      });
      id = data.id;
      if (ai) {
        const options = { type, difficulty, count: Number(count), marksConfig: { mode: "fixed", fixedMarks: Number(marks) } };
        const [path, body] =
          source === "topics" ? ["ai-generate", { topics }] : source === "document" ? ["document-generate", { docId: doc!.id, topics }] : ["curriculum-generate", { topicSlugs: slugs }];
        await api(`/quizzes/${id}/${path}`, { method: "POST", body: { ...options, ...(body as object) } });
        setStage("writing");
        await waitForQuestions(id, ctl.signal);
      }
      if (!ctl.signal.aborted) router.replace(`/teacher/quizzes/${id}`);
    } catch (err) {
      if (ctl.signal.aborted) return;
      const timedOut = !(err instanceof ApiError);
      if (id && !timedOut) await api(`/quizzes/${id}`, { method: "DELETE" }).catch(() => {}); // don't leave an empty quiz behind
      setError(
        timedOut
          ? "This is taking longer than usual. The quiz is in your drafts, and the questions will show up there if they finish."
          : id
            ? "The questions couldn't be written, so no quiz was made. Your choices are still here: try again, or ask for fewer questions."
            : errorMessage(err),
      );
      setStage("");
    }
  };

  if (stage === "writing")
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-24 text-center">
        <LoaderCircle className="size-8 animate-spin text-brand-ink" aria-hidden />
        <h1 className="font-display text-2xl font-bold">Writing {plural(Number(count), "question")}</h1>
        <p className="max-w-md text-muted-foreground">This can take a minute or two. You can leave this page: the quiz will be in your drafts when it&apos;s ready.</p>
      </div>
    );

  return (
    <div className="max-w-2xl space-y-8">
      <PageHeader title="Create a quiz" back={{ href: "/teacher/quizzes", label: "All quizzes" }}>It stays a draft until you open it to students.</PageHeader>
      <form className="space-y-8" onSubmit={(e) => void create(e)}>
        <div className="space-y-6">
          <TextField label="Title" required minLength={3} maxLength={200} placeholder="Fractions, week 4" value={title} onChange={(e) => setTitle(e.target.value)} />
          <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={chosenSubject} onChange={(e) => { setSubject(e.target.value); setTopics([]); }} />
          <Choices label="Level" options={LEVELS} value={chosenLevel} onToggle={setLevel} />
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField label="Time allowed, in minutes" type="number" inputMode="numeric" required min={1} max={480} value={duration} onChange={(e) => setDuration(e.target.value)} />
            <Choices label="Kind" options={["Quiz", "Test or exam"] as const} value={category} onToggle={setCategory} />
          </div>
          {!!classes.data?.length && (
            <Choices
              label="Set it for (optional)"
              hint="You can do this later too."
              options={classes.data.map((c) => c.name)}
              value={classes.data.filter((c) => chosenClasses.includes(c.id)).map((c) => c.name)}
              onToggle={(name) => {
                const id = classes.data!.find((c) => c.name === name)!.id; // names are unique per teacher
                setClassIds(chosenClasses.includes(id) ? chosenClasses.filter((x) => x !== id) : [...chosenClasses, id]);
              }}
            />
          )}
        </div>

        <fieldset className="space-y-3">
          <legend className="font-display text-xl font-semibold">Questions</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {SOURCES.map((s) => (
              <label key={s.key} className={cn(cardClass, "cursor-pointer p-4 has-focus-visible:ring-3 has-focus-visible:ring-ring/60", source === s.key ? "border-primary bg-primary/10" : "hover:border-foreground/30")}>
                <input type="radio" name="source" className="sr-only" checked={source === s.key} onChange={() => { setSource(s.key); setError(""); }} />
                <span className="block font-semibold">{s.title}</span>
                <span className="block text-sm text-muted-foreground">{s.detail}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {source === "topics" && (chosenSubject ? <TopicPicker key={chosenSubject} subject={chosenSubject} value={topics} onChange={setTopics} /> : <p className="text-muted-foreground">Choose a subject to see its topics.</p>)}
        {source === "document" && (
          <DocumentPicker
            value={doc}
            onChange={(d) => {
              setDoc(d);
              setTopics(d?.topics ?? []);
            }}
          />
        )}
        {source === "document" && doc && <TopicPicker key={doc.id} subject="" extra={doc.topics} value={topics} onChange={setTopics} />}
        {source === "notes" && <NotesPicker value={slugs} onChange={setSlugs} />}

        {ai && (
          <div className="grid gap-6 sm:grid-cols-2">
            <SelectField label="Kind of question" options={TYPES} value={type} onChange={(e) => setType(e.target.value)} />
            <SelectField label="Difficulty" options={DIFFICULTY} value={difficulty} onChange={(e) => setDifficulty(e.target.value)} />
            <TextField label="How many questions" type="number" inputMode="numeric" required min={1} max={50} value={count} onChange={(e) => setCount(e.target.value)} />
            <TextField label="Marks for each" type="number" inputMode="numeric" required min={1} max={50} value={marks} onChange={(e) => setMarks(e.target.value)} />
          </div>
        )}
        <SelectField label="Written answers" options={MARKING} value={marking} onChange={(e) => setMarking(e.target.value)} />

        {ai && <p className="text-sm text-muted-foreground">AI can get questions and answers wrong. You&apos;ll see every one before students do.</p>}
        {error && <Notice>{error}</Notice>}
        <SubmitButton pending={!!stage} disabled={!ready} className="sm:w-auto sm:px-8">{ai ? "Write the questions" : "Create and add questions"}</SubmitButton>
      </form>
    </div>
  );
}

type Uploaded = { docId: string; filename: string; suggestedTopics: string[]; hasExtractedText: boolean };

function DocumentPicker({ value, onChange }: { value: Doc | null; onChange: (doc: Doc | null) => void }) {
  const earlier = useApi<{ id: string; filename: string; extractedText: string | null }[]>("/quizzes/documents");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const usable = earlier.data?.filter((d) => d.extractedText) ?? [];

  const upload = async (picked: File[]) => {
    setFiles(picked);
    setError("");
    onChange(null);
    if (!picked[0]) return;
    setBusy(true);
    try {
      const { data } = await api<{ data: Uploaded }>("/quizzes/document/upload", { method: "POST", body: form({ file: picked[0] }) });
      if (data.hasExtractedText) onChange({ id: data.docId, name: data.filename, topics: data.suggestedTopics });
      else setError("We couldn't find any text in this file. Scanned pages don't work: try a PDF or Word file with real text.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileField label="Document" hint="PDF or Word, up to 10 MB." accept=".pdf,.docx" maxMb={10} files={files} onChange={(f) => void upload(f)} />
      {busy && <p role="status" className="flex items-center gap-2 text-sm"><LoaderCircle className="size-4 animate-spin" aria-hidden /> Reading your document</p>}
      {error && <Notice>{error}</Notice>}
      {!files.length && usable.length > 0 && (
        <SelectField
          label="Or use one you uploaded before"
          placeholder="Choose a document"
          options={usable.map((d) => ({ value: d.id, label: d.filename }))}
          value={value?.id ?? ""}
          onChange={(e) => {
            const d = usable.find((x) => x.id === e.target.value);
            onChange(d ? { id: d.id, name: d.filename, topics: [] } : null);
          }}
        />
      )}
      {value && files.length > 0 && <Notice tone="success">Ready. {value.topics.length ? "Untick any topics below you don't want questions on." : "Add topics below, or leave them out to cover the whole document."}</Notice>}
    </div>
  );
}

type Named = { id: string; name: string };
const MAX_NOTES = 6;

function NotesPicker({ value, onChange }: { value: string[]; onChange: (slugs: string[]) => void }) {
  const subjects = useApi<Named[]>("/curriculum/subjects");
  const levels = useApi<Named[]>("/curriculum/class-levels");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const query = new URLSearchParams({ subject_id: subject, limit: "50", ...(level && { class_level_id: level }) });
  const topics = useApi<{ slug: string; topic: string; class_levels: Named }[]>(subject ? `/curriculum/topics?${query}` : null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <select aria-label="Notes subject" className={selectClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Choose a subject</option>
          {subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select aria-label="Notes class" className={selectClass} value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">All classes</option>
          {levels.data?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{value.length} of {MAX_NOTES} chosen: {value.map((s) => names[s]).join(", ")}</span>
          <Button type="button" variant="ghost" className="h-8" onClick={() => onChange([])}>Clear</Button>
        </div>
      )}
      {subject && (
        <Async of={topics} rows={2}>
          {(all) =>
            all.length ? (
              <ul className="grid max-h-72 gap-x-4 overflow-y-auto rounded-xl border px-3 py-1 sm:grid-cols-2">
                {all.map((t) => (
                  <li key={t.slug}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        className="size-4.5 shrink-0 accent-primary"
                        checked={value.includes(t.slug)}
                        disabled={!value.includes(t.slug) && value.length >= MAX_NOTES}
                        onChange={(e) => {
                          setNames({ ...names, [t.slug]: t.topic });
                          onChange(e.target.checked ? [...value, t.slug] : value.filter((s) => s !== t.slug));
                        }}
                      />
                      <span className="min-w-0">{t.topic} <span className="text-sm text-muted-foreground">{t.class_levels?.name}</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No notes for this subject yet.</p>
            )
          }
        </Async>
      )}
    </div>
  );
}
