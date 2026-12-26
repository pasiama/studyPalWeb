"use client";

import { LoaderCircle } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { Confirm } from "@/components/app/confirm";
import { SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Async, PageHeader, Tabs } from "@/components/app/page";
import { AssignQuiz } from "@/components/app/teacher/assign-quiz";
import { QuizMarking } from "@/components/app/teacher/quiz-marking";
import { QuizQuestions, type SavedQuestion } from "@/components/app/teacher/quiz-questions";
import { QuizResults } from "@/components/app/teacher/quiz-results";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { plural, shortDate } from "@/lib/app/format";
import { waitForQuestions } from "@/lib/app/generation";
import { type ClassSummary, DIFFICULTY, quizStatus } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";

type Quiz = {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  level: string;
  duration: number;
  status: string;
  sourceType: string | null;
  difficulty: string;
  category: string | null;
  questions: SavedQuestion[];
  classroomAssignments: { dueDate: string | null; classroom: { id: string; name: string } }[];
  _count: { submissions: number };
};
type Waiting = { submissions: unknown[] };

export default function QuizPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const tab = useSearchParams().get("tab") ?? "questions";
  const quiz = useApi<Quiz>(`/quizzes/${id}`);
  const waiting = useApi<Waiting>(`/quizzes/${id}/pending-reviews`);
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  const [dialog, setDialog] = useState<"assign" | "edit" | "delete" | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const base = `/teacher/quizzes/${id}`;

  const setStatus = async (action: "open" | "close") => {
    setBusy(true);
    setNotice(null);
    try {
      await api(`/quizzes/${id}/status`, { method: "PATCH", body: { action } });
      setNotice({ tone: "success", text: action === "open" ? "Quiz opened. Students in its classes can take it now." : "Quiz closed. Students keep their results but can't take it." });
      quiz.reload();
    } catch (e) {
      setNotice({ tone: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };
  const done = (text: string) => {
    setDialog(null);
    setNotice({ tone: "success", text });
    quiz.reload();
  };

  return (
    <Async of={quiz} rows={5} notFound="We couldn't find this quiz.">
      {(q) => {
        const assigned = q.classroomAssignments;
        const free = classes.data?.filter((c) => !assigned.some((a) => a.classroom.id === c.id)) ?? [];
        const open = q.status === "PUBLISHED";
        const writing = !q.questions.length && q.sourceType !== "MANUAL";
        return (
          <div className="space-y-6">
            <PageHeader
              title={q.title}
              back={{ href: "/teacher/quizzes", label: "All quizzes" }}
              action={
                <div className="flex flex-wrap gap-2">
                  {open ? (
                    <Button variant="outline" className="h-11 rounded-xl px-4" disabled={busy} onClick={() => void setStatus("close")}>Close quiz</Button>
                  ) : (
                    <Button className="h-11 rounded-xl px-5 font-semibold" disabled={busy || !q.questions.length} onClick={() => void setStatus("open")}>{q.status === "ARCHIVED" ? "Open again" : "Open to students"}</Button>
                  )}
                  {free.length > 0 && <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setDialog("assign")}>Set for a class</Button>}
                  <Button variant="ghost" className="h-11 rounded-xl px-4" onClick={() => setDialog("edit")}>Edit</Button>
                  {!q._count.submissions && <Button variant="ghost" className="h-11 rounded-xl px-4" onClick={() => setDialog("delete")}>Delete</Button>}
                </div>
              }
            >
              <p>
                <span className="font-semibold text-foreground">{quizStatus(q.status)}.</span> {q.subject}, {q.level}. {plural(q.questions.length, "question")}, {plural(q.questions.reduce((n, x) => n + x.marks, 0), "mark")}, {plural(q.duration, "minute")}. {q.category === "assessment" ? "Test or exam" : "Quiz"}, {(DIFFICULTY.find((d) => d.value === q.difficulty)?.label ?? "Medium").replace(/^[EMH]/, (c) => c.toLowerCase())}.
              </p>
              <p>
                {assigned.length
                  ? `For ${assigned.map((a) => `${a.classroom.name}${a.dueDate ? ` (due ${shortDate(a.dueDate)})` : ""}`).join(", ")}.`
                  : "Not set for a class yet, so students can't see it."}
              </p>
              {q.description && <p className="mt-2">{q.description}</p>}
            </PageHeader>
            {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
            <Tabs
              label="Quiz views"
              items={[
                { key: "questions", label: "Questions", count: q.questions.length },
                { key: "marking", label: "Marking", count: waiting.data?.submissions.length },
                { key: "results", label: "Results", count: q._count.submissions },
              ].map((t) => ({ label: t.label, count: t.count, href: t.key === "questions" ? base : `${base}?tab=${t.key}`, current: tab === t.key }))}
            />
            {tab === "marking" ? (
              <QuizMarking quizId={id} onMarked={waiting.reload} />
            ) : tab === "results" ? (
              <QuizResults quizId={id} />
            ) : writing ? (
              <StillWriting quizId={id} onReady={quiz.reload} />
            ) : (
              <QuizQuestions quizId={id} questions={q.questions} locked={q._count.submissions > 0} open={open} onChanged={quiz.reload} />
            )}

            <Modal open={dialog === "assign"} onClose={() => setDialog(null)} title="Set for a class" description={open ? "Students in the class can take it right away." : "Students see it once you open the quiz."}>
              <AssignQuiz quizId={id} choices={free} onDone={() => done("Quiz set for the class.")} />
            </Modal>
            <Modal open={dialog === "edit"} onClose={() => setDialog(null)} title="Edit quiz">
              <EditForm q={q} onDone={() => done("Changes saved.")} />
            </Modal>
            <Confirm
              open={dialog === "delete"}
              onClose={() => setDialog(null)}
              title="Delete this quiz?"
              description="Its questions go too. This can't be undone."
              action="Delete quiz"
              run={() => api(`/quizzes/${id}`, { method: "DELETE" })}
              onDone={() => router.replace("/teacher/quizzes")}
            />
          </div>
        );
      }}
    </Async>
  );
}

/** Shown when the teacher comes back before the AI has finished. */
function StillWriting({ quizId, onReady }: { quizId: string; onReady: () => void }) {
  const [failed, setFailed] = useState(false);
  const ready = useEffectEvent(onReady);
  useEffect(() => {
    const ctl = new AbortController();
    waitForQuestions(quizId, ctl.signal).then(
      () => !ctl.signal.aborted && ready(),
      () => !ctl.signal.aborted && setFailed(true),
    );
    return () => ctl.abort();
  }, [quizId]);
  if (failed) return <Notice>The questions for this quiz couldn&apos;t be written. Create the quiz again, or ask for fewer questions.</Notice>;
  return (
    <p role="status" className="flex items-center gap-3 py-10">
      <LoaderCircle className="size-5 animate-spin text-brand-ink" aria-hidden /> AI is still writing these questions. They&apos;ll show up here when they&apos;re ready.
    </p>
  );
}

function EditForm({ q, onDone }: { q: Quiz; onDone: () => void }) {
  const [title, setTitle] = useState(q.title);
  const [duration, setDuration] = useState(String(q.duration));
  const [description, setDescription] = useState(q.description ?? "");
  const [difficulty, setDifficulty] = useState(q.difficulty);
  const [kind, setKind] = useState<"Quiz" | "Test or exam">(q.category === "assessment" ? "Test or exam" : "Quiz");
  const { pending, error, send } = useSend();
  const body = { title: title.trim(), duration: Number(duration), description: description.trim() || null, difficulty, category: kind === "Quiz" ? "quiz" : "assessment" };
  return (
    <form className="space-y-5" onSubmit={send(() => api(`/quizzes/${q.id}`, { method: "PUT", body }), onDone)}>
      <TextField label="Title" required minLength={3} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label="Description (optional)" maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} />
      <Choices label="Kind" options={["Quiz", "Test or exam"] as const} value={kind} onToggle={setKind} />
      <SelectField label="Difficulty" options={DIFFICULTY} value={difficulty} onChange={(e) => setDifficulty(e.target.value)} />
      <TextField label="Time allowed, in minutes" type="number" inputMode="numeric" required min={1} max={480} value={duration} onChange={(e) => setDuration(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={title.trim().length < 3}>Save changes</SubmitButton>
    </form>
  );
}
