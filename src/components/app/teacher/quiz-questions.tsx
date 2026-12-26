"use client";

import { Check, ListPlus } from "lucide-react";
import { useState } from "react";
import { Bubble } from "@/components/app/bubble";
import { Confirm } from "@/components/app/confirm";
import { Notice, SubmitButton } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { ActionLink, Async, Empty, SearchField, cardClass } from "@/components/app/page";
import { Picture } from "@/components/app/picture";
import { RichText } from "@/components/app/rich-text";
import { QuestionEditor } from "@/components/app/teacher/question-editor";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { parseJson, plural } from "@/lib/app/format";
import { type NewQuestion, QUESTION_TYPES } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

export type SavedQuestion = {
  id: string;
  type: string;
  prompt: string;
  marks: number;
  topic: string | null;
  section?: string | null;
  imageUrl?: string | null;
  labelMarkers?: string | null;
  correctAnswer: string | null;
  explanation: string | null;
  options: { letter: string; text: string }[];
  rubric?: { expectedAnswer: string | null } | null;
};

/** Marked by matching against an answer, so without one every student gets it wrong. */
export const missingAnswer = (q: SavedQuestion) =>
  ((q.type === "MCQ" || q.type === "TRUE_FALSE" || q.type === "FILL_GAP") && !q.correctAnswer?.trim()) || (q.type === "MCQ" && !q.options.some((o) => o.letter === q.correctAnswer));

/** A question with its answer shown, for the teacher to check. */
export function QuestionCard({ q, n, children }: { q: SavedQuestion; n?: number; children?: React.ReactNode }) {
  const model = q.rubric?.expectedAnswer || (q.type === "DIAGRAM_LABEL" ? parseJson<{ expectedLabel: string }[]>(q.labelMarkers, []).map((m, i) => `${i + 1}. ${m.expectedLabel}`).join("\n") : q.correctAnswer);
  return (
    <li className={cn(cardClass, "space-y-4")}>
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          {n && <span className="font-semibold text-foreground">Question {n}. </span>}
          {[QUESTION_TYPES[q.type] ?? "Question", q.topic].filter(Boolean).join(", ")}
        </p>
        <p className="shrink-0">{plural(q.marks, "mark")}</p>
      </div>
      <RichText text={q.prompt} />
      {q.imageUrl && <Picture src={q.imageUrl} alt="Diagram for this question" className="max-h-80 rounded-xl border bg-white" />}
      {q.type === "MCQ" ? (
        <ul className="space-y-1.5">
          {q.options.toSorted((a, b) => a.letter.localeCompare(b.letter)).map((o) => (
            <li key={o.letter} className="flex items-center gap-3">
              <Bubble shaded={o.letter === q.correctAnswer}>{o.letter}</Bubble>
              <RichText text={o.text} inline className="min-w-0" />
              {o.letter === q.correctAnswer && <span className="flex shrink-0 items-center gap-1 text-sm font-medium"><Check className="size-4 text-success" aria-hidden /> Correct</span>}
            </li>
          ))}
        </ul>
      ) : (
        model && (
          <div>
            <p className="text-sm font-semibold">{q.type === "ESSAY" || q.type === "THEORY" ? "Model answer" : "Correct answer"}</p>
            <RichText text={model} />
          </div>
        )
      )}
      {missingAnswer(q) && <p className="text-sm font-medium text-destructive">No correct answer is set, so every student will get this wrong.</p>}
      {q.explanation && (
        <div className="border-l-4 border-primary pl-4">
          <p className="text-sm font-semibold">Why</p>
          <RichText text={q.explanation} />
        </div>
      )}
      {children}
    </li>
  );
}

export function QuizQuestions({ quizId, questions, locked, open, onChanged }: { quizId: string; questions: SavedQuestion[]; locked: boolean; open: boolean; onChanged: () => void }) {
  const [adding, setAdding] = useState<"write" | "bank" | null>(null);
  const [changing, setChanging] = useState<{ q: SavedQuestion; n: number; how: "edit" | "remove" } | null>(null);
  const editable = !locked && !open;
  const [notice, setNotice] = useState("");
  const save = (list: NewQuestion[]) => api(`/quizzes/${quizId}/questions`, { method: "POST", body: { questions: list } });
  const incomplete = questions.filter(missingAnswer).length;
  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => { setNotice(""); setAdding("write"); }}>Write a question</Button>
      <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => { setNotice(""); setAdding("bank"); }}>Add from question bank</Button>
    </div>
  );
  return (
    <div className="space-y-5">
      {incomplete > 0 && (
        <Notice>
          {plural(incomplete, "question has", "questions have")} no correct answer set, so every student will get {incomplete === 1 ? "it" : "them"} wrong. {editable ? "Edit or remove" : locked ? "Too late to change" : "Close the quiz, then edit or remove"} {incomplete === 1 ? "it" : "them"}.
        </Notice>
      )}
      {locked ? <p className="text-muted-foreground">Students have taken this quiz, so its questions stay as they are.</p> : questions.length > 0 && actions}
      {open && !locked && questions.length > 0 && <p className="text-muted-foreground">To edit or remove a question, close the quiz first. You can open it again after.</p>}
      {questions.length ? (
        <ol className="space-y-4">
          {questions.map((q, i) => (
            <QuestionCard key={q.id} q={q} n={i + 1}>
              {editable && (
                <div className="flex justify-end gap-2 border-t pt-3">
                  <Button variant="ghost" className="h-10 px-4" aria-label={`Remove question ${i + 1}`} onClick={() => setChanging({ q, n: i + 1, how: "remove" })}>Remove</Button>
                  <Button variant="outline" className="h-10 rounded-xl px-4" aria-label={`Edit question ${i + 1}`} onClick={() => setChanging({ q, n: i + 1, how: "edit" })}>Edit</Button>
                </div>
              )}
            </QuestionCard>
          ))}
        </ol>
      ) : (
        <Empty icon={ListPlus} title="No questions yet" action={actions}>Write them one at a time, or pick some from your question bank.</Empty>
      )}
      <Modal open={adding === "write"} onClose={() => setAdding(null)} title="Write a question">
        {notice && <Notice tone="success">{notice}</Notice>}
        <QuestionEditor
          save={(q) => save([q])}
          onSaved={() => {
            setNotice("Question added. Write another, or close this when you're done.");
            onChanged();
          }}
        />
      </Modal>
      <Modal open={changing?.how === "edit"} onClose={() => setChanging(null)} title={`Edit question ${changing?.n ?? ""}`}>
        {changing && (
          <QuestionEditor
            initial={{
              type: changing.q.type,
              prompt: changing.q.prompt,
              marks: changing.q.marks,
              topic: changing.q.topic ?? undefined,
              explanation: changing.q.explanation ?? undefined,
              correctAnswer: changing.q.rubric?.expectedAnswer || changing.q.correctAnswer || undefined,
              options: changing.q.options,
            }}
            save={(q) => api(`/quizzes/${quizId}/questions/${changing.q.id}`, { method: "PUT", body: q })}
            onSaved={() => {
              setChanging(null);
              onChanged();
            }}
          />
        )}
      </Modal>
      <Confirm
        open={changing?.how === "remove"}
        onClose={() => setChanging(null)}
        title={`Remove question ${changing?.n ?? ""}?`}
        description="It goes from this quiz only. A copy in your question bank stays."
        action="Remove question"
        run={() => api(`/quizzes/${quizId}/questions/${changing!.q.id}`, { method: "DELETE" })}
        onDone={() => {
          setChanging(null);
          onChanged();
        }}
      />
      <Modal open={adding === "bank"} onClose={() => setAdding(null)} title="Add from question bank">
        <BankPicker
          save={save}
          onDone={() => {
            setAdding(null);
            onChanged();
          }}
        />
      </Modal>
    </div>
  );
}

function BankPicker({ save, onDone }: { save: (list: NewQuestion[]) => Promise<unknown>; onDone: () => void }) {
  const bank = useApi<(SavedQuestion & { subject: string })[]>("/question-bank");
  const [search, setSearch] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const { pending, error, send } = useSend();
  return (
    <Async of={bank} rows={2}>
      {(all) => {
        if (!all.length)
          return (
            <div className="space-y-4">
              <p>Your question bank is empty. Add questions to it from a PDF, or write them there.</p>
              <ActionLink href="/teacher/question-bank" variant="outline">Open question bank</ActionLink>
            </div>
          );
        const term = search.trim().toLowerCase();
        const shown = all.filter((q) => `${q.prompt} ${q.subject} ${q.topic ?? ""}`.toLowerCase().includes(term));
        const chosen = all.filter((q) => ids.includes(q.id));
        const list = (): NewQuestion[] =>
          chosen.map((q) => ({
            type: q.type,
            prompt: q.prompt,
            marks: q.marks,
            topic: q.topic ?? undefined,
            explanation: q.explanation ?? undefined,
            correctAnswer: q.correctAnswer ?? undefined,
            options: q.type === "MCQ" ? q.options.map(({ letter, text }) => ({ letter, text })) : undefined,
          }));
        return (
          <form className="space-y-4" onSubmit={send(() => save(list()), onDone)}>
            <SearchField label="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} />
            <ul className="max-h-80 divide-y overflow-y-auto rounded-xl border px-3">
              {shown.map((q) => (
                <li key={q.id}>
                  <label className="flex cursor-pointer items-start gap-3 py-3">
                    <input type="checkbox" className="mt-1 size-4.5 shrink-0 accent-primary" checked={ids.includes(q.id)} onChange={(e) => setIds(e.target.checked ? [...ids, q.id] : ids.filter((x) => x !== q.id))} />
                    <span className="min-w-0">
                      <RichText text={q.prompt} inline className="line-clamp-3 block" />
                      <span className="block text-sm text-muted-foreground">{[q.subject, QUESTION_TYPES[q.type], plural(q.marks, "mark")].filter(Boolean).join(", ")}</span>
                    </span>
                  </label>
                </li>
              ))}
              {!shown.length && <li className="py-3 text-muted-foreground">No questions match.</li>}
            </ul>
            {error && <Notice>{error}</Notice>}
            <SubmitButton pending={pending} disabled={!ids.length}>{ids.length ? `Add ${plural(ids.length, "question")}` : "Add questions"}</SubmitButton>
          </form>
        );
      }}
    </Async>
  );
}
