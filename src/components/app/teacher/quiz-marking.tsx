"use client";

import { ClipboardCheck } from "lucide-react";
import { useState } from "react";
import { TextArea } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Async, Empty, cardClass } from "@/components/app/page";
import { Avatar, Picture } from "@/components/app/picture";
import { RichText } from "@/components/app/rich-text";
import { api } from "@/lib/app/client";
import { parseJson, plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";

type Pending = {
  id: string;
  question: { prompt: string; type: string; marks: number; correctAnswer: string | null; rubric: string | null; imageUrl: string | null };
  userResponse: string;
  answerFileUrl: string | null;
  aiScore: number | null;
  aiFeedback: string | null;
};
type Paper = { id: string; student: { id: string; name: string | null; avatarUrl: string | null }; score: number; maxScore: number; completedAt: string; pendingAnswers: Pending[] };

export function QuizMarking({ quizId, onMarked }: { quizId: string; onMarked: () => void }) {
  const queue = useApi<{ submissions: Paper[] }>(`/quizzes/${quizId}/pending-reviews`);
  const [notice, setNotice] = useState("");
  return (
    <div className="max-w-3xl space-y-5">
      {notice && <Notice tone="success">{notice}</Notice>}
      <Async of={queue}>
        {({ submissions }) =>
          submissions.length ? (
            <>
              <p className="text-muted-foreground">{plural(submissions.length, "paper")} to mark. Students see their final score once every answer has a mark.</p>
              <ul className="space-y-4">
                {submissions.map((p, i) => (
                  <PaperCard
                    key={p.id}
                    p={p}
                    open={i === 0}
                    onDone={() => {
                      setNotice(`${p.student.name ?? "The student"}'s paper is marked.`);
                      queue.reload();
                      onMarked();
                    }}
                  />
                ))}
              </ul>
            </>
          ) : (
            <Empty icon={ClipboardCheck} title="Nothing to mark">Papers with written answers show up here when students hand them in.</Empty>
          )
        }
      </Async>
    </div>
  );
}

const isBlank = (a: Pending) => !a.userResponse?.trim() && !a.answerFileUrl;

function PaperCard({ p, open, onDone }: { p: Paper; open: boolean; onDone: () => void }) {
  // AI's suggestion is filled in as a starting point. Blank answers can't earn marks.
  const [marks, setMarks] = useState<Record<string, string>>(() =>
    Object.fromEntries(p.pendingAnswers.map((a) => [a.id, isBlank(a) ? "0" : a.aiScore === null ? "" : String(a.aiScore)])),
  );
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const { pending, error, send } = useSend();
  return (
    <li className={cardClass}>
      <details open={open} className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <Avatar name={p.student.name} src={p.student.avatarUrl} />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{p.student.name ?? "Student"}</span>
            <span className="block text-sm text-muted-foreground">{plural(p.pendingAnswers.length, "answer")} to mark. Handed in {shortDate(p.completedAt)}</span>
          </span>
          <span className="text-sm font-medium text-brand-ink group-open:hidden">Mark</span>
          <span className="hidden text-sm font-medium text-brand-ink group-open:inline">Hide</span>
        </summary>
        <form
          className="mt-5 space-y-8 border-t pt-5"
          onSubmit={send(
            () =>
              api(`/quizzes/submissions/${p.id}/bulk-grade`, {
                method: "POST",
                body: { grades: p.pendingAnswers.map((a) => ({ answerId: a.id, teacherScore: Number(marks[a.id]), teacherFeedback: feedback[a.id]?.trim() || undefined })) },
              }),
            onDone,
          )}
        >
          {p.pendingAnswers.map((a) => {
            const guide = a.question.rubric || a.question.correctAnswer;
            const said = a.question.type === "DIAGRAM_LABEL" ? parseJson<{ label: string }[]>(a.userResponse, []).map((l, i) => `${i + 1}. ${l.label || "blank"}`).join("\n") : a.userResponse;
            return (
              <div key={a.id} className="space-y-4">
                <RichText text={a.question.prompt} className="font-medium" />
                {a.question.imageUrl && <Picture src={a.question.imageUrl} alt="Diagram for this question" className="max-h-64 rounded-xl border bg-white" />}
                <div className="rounded-xl bg-muted p-4">
                  <p className="text-sm font-semibold">Their answer</p>
                  {a.answerFileUrl ? (
                    <Picture src={a.answerFileUrl} alt="Drawn answer" className="mt-2 max-h-96 rounded-lg border bg-white" />
                  ) : isBlank(a) ? (
                    <p className="text-muted-foreground">Left blank</p>
                  ) : (
                    <p className="break-words whitespace-pre-line">{said}</p>
                  )}
                </div>
                {guide && (
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold">Model answer</summary>
                    <RichText text={guide} className="mt-2" />
                  </details>
                )}
                {a.aiScore !== null && !isBlank(a) && (
                  <div className="border-l-4 border-primary pl-4">
                    <p className="text-sm font-semibold">AI suggests {a.aiScore} of {a.question.marks}</p>
                    <RichText text={a.aiFeedback} />
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
                  <TextField
                    label={`Mark out of ${a.question.marks}`}
                    type="number"
                    inputMode="numeric"
                    required
                    min={0}
                    max={a.question.marks}
                    value={marks[a.id]}
                    onChange={(e) => setMarks({ ...marks, [a.id]: e.target.value })}
                  />
                  <TextArea label="Feedback (optional)" rows={2} value={feedback[a.id] ?? ""} onChange={(e) => setFeedback({ ...feedback, [a.id]: e.target.value })} />
                </div>
              </div>
            );
          })}
          {error && <Notice>{error}</Notice>}
          <SubmitButton pending={pending} disabled={p.pendingAnswers.some((a) => marks[a.id] === "")} className="sm:w-auto sm:px-8">Save marks</SubmitButton>
        </form>
      </details>
    </li>
  );
}
