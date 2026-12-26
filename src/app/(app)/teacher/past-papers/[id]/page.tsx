"use client";

import { LoaderCircle } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Confirm } from "@/components/app/confirm";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { ActionLink, Async, PageHeader, Section, cardClass } from "@/components/app/page";
import { QuestionCard } from "@/components/app/teacher/quiz-questions";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { plural } from "@/lib/app/format";
import { type PastPaper, isReading } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Extracted = {
  questions: { order: number; section: string | null; text: string; options: { letter: string; text: string }[]; answer: string | null; answerText: string | null }[];
  stats: { questionCount: number; questionsWithAnswers: number };
  warnings: string[];
};
type Paper = PastPaper & { fileUrl: string; extractedJson: Extracted | null };

export default function PastPaperPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const paper = useApi<Paper>(`/documents/${id}`);
  const status = useApi<{ canRetry: boolean }>(`/documents/${id}/status`);
  const [dialog, setDialog] = useState<"import" | "delete" | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");
  const reading = !!paper.data && isReading(paper.data);
  const { reload } = paper;
  const { reload: reloadStatus } = status;
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(() => { reload(); reloadStatus(); }, 5000);
    return () => clearInterval(timer);
  }, [reading, reload, reloadStatus]);

  const retry = async () => {
    setRetrying(true);
    setError("");
    try {
      await api(`/documents/${id}/retry`, { method: "POST" });
      reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Async of={paper} rows={4} notFound="We couldn't find this paper.">
      {(d) => {
        const found = d.extractedJson;
        const missing = found ? found.stats.questionCount - found.stats.questionsWithAnswers : 0;
        const canImport = d.status === "COMPLETED" && !d.importedTestId && !!found?.questions.length;
        return (
          <div className="max-w-3xl space-y-8">
            <PageHeader
              title={d.title}
              back={{ href: "/teacher/past-papers", label: "All papers" }}
              action={
                <div className="flex flex-wrap gap-2">
                  {canImport && <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setDialog("import")}>Make a quiz</Button>}
                  {d.importedTestId && <ActionLink href={`/teacher/quizzes/${d.importedTestId}`}>Open the quiz</ActionLink>}
                  <Button render={<a href={d.fileUrl} target="_blank" rel="noreferrer" />} nativeButton={false} variant="outline" className="h-11 rounded-xl px-4">Open PDF</Button>
                  <Button variant="ghost" className="h-11 rounded-xl px-4" onClick={() => setDialog("delete")}>Delete</Button>
                </div>
              }
            >
              {[d.subject, d.level, d.year, d.paper && `Paper ${d.paper}`].filter(Boolean).join(", ") || d.originalFilename}
            </PageHeader>
            {error && <Notice>{error}</Notice>}
            {reading && (
              <p role="status" className={cn(cardClass, "flex items-center gap-3")}>
                <LoaderCircle className="size-5 shrink-0 animate-spin text-brand-ink" aria-hidden /> Reading the paper. This takes a few minutes, and you can leave this page.
              </p>
            )}
            {d.status === "FAILED" && (
              <div className="space-y-3">
                <Notice>We couldn&apos;t read this paper. {d.processingError}</Notice>
                {status.data?.canRetry ? (
                  <Button variant="outline" className="h-11 rounded-xl px-5" disabled={retrying} onClick={() => void retry()}>Try again</Button>
                ) : (
                  status.data && <p>It has been tried as many times as we allow. Delete it and upload a clearer copy.</p>
                )}
              </div>
            )}
            {found && d.status === "COMPLETED" && (
              <Section title={found.questions.length ? `${plural(found.questions.length, "question")} found` : "No questions found"}>
                {missing > 0 && !d.importedTestId && (
                  <Notice>
                    {plural(missing, "question has", "questions have")} no answer in the paper. Students would be marked wrong on multiple choice questions without one, and there is no way to add answers yet.
                  </Notice>
                )}
                {found.warnings.map((w) => <p key={w} className="text-sm text-muted-foreground">{w}</p>)}
                <ol className="space-y-4">
                  {found.questions.map((q, i) => (
                    <QuestionCard
                      key={i}
                      n={i + 1}
                      q={{
                        id: String(i),
                        type: q.options.length >= 2 ? "MCQ" : "ESSAY",
                        prompt: q.text,
                        marks: 1,
                        topic: q.section,
                        correctAnswer: q.options.length >= 2 ? q.answer : q.answerText,
                        explanation: null,
                        options: q.options,
                      }}
                    />
                  ))}
                </ol>
              </Section>
            )}
            <Modal open={dialog === "import"} onClose={() => setDialog(null)} title="Make a quiz" description="It's saved as a draft with 1 mark for each question, so you can check it before students see it.">
              <ImportForm d={d} onDone={(quizId) => router.push(`/teacher/quizzes/${quizId}`)} />
            </Modal>
            <Confirm
              open={dialog === "delete"}
              onClose={() => setDialog(null)}
              title="Delete this paper?"
              description={d.importedTestId ? "The quiz made from it stays." : "The PDF and its questions go too."}
              action="Delete paper"
              run={() => api(`/documents/${id}`, { method: "DELETE" })}
              onDone={() => router.replace("/teacher/past-papers")}
            />
          </div>
        );
      }}
    </Async>
  );
}

function ImportForm({ d, onDone }: { d: Paper; onDone: (quizId: string) => void }) {
  const [title, setTitle] = useState(d.title);
  const [duration, setDuration] = useState("60");
  const { pending, error, send } = useSend();
  const submit = (e: React.FormEvent) => {
    let quizId = "";
    void send(
      async () => {
        quizId = (await api<{ data: { testId: string } }>(`/documents/${d.id}/import-questions`, { method: "POST", body: { title: title.trim(), duration: Number(duration) } })).data.testId;
      },
      () => onDone(quizId),
    )(e);
  };
  return (
    <form className="space-y-5" onSubmit={submit}>
      <TextField label="Title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField label="Time allowed, in minutes" type="number" inputMode="numeric" required min={5} max={300} value={duration} onChange={(e) => setDuration(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!title.trim()}>Make quiz</SubmitButton>
    </form>
  );
}
