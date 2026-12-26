"use client";

import { Clock, LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Bubble } from "@/components/app/bubble";
import { Notice } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { ActionLink, Async } from "@/components/app/page";
import { Picture } from "@/components/app/picture";
import { RichText } from "@/components/app/rich-text";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { type Attempt, clearAttempt, loadAttempt, saveAttempt } from "@/lib/app/exam-attempt";
import { parseJson, plural } from "@/lib/app/format";
import { type Question, isDrawn, isOptional } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { DrawPad } from "./draw-pad";

type Test = {
  id: string;
  title: string;
  subject: string;
  duration: number;
  questions: Question[];
};

const LOW_TIME = 5 * 60;

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

export function Exam({ testId }: { testId: string }) {
  const { user } = useAuth();
  const test = useApi<Test>(`/tests/${testId}`);
  const classId = useSearchParams().get("class");
  const back = classId ? `/student/classrooms/${classId}?tab=assignments` : "/student/practice";
  const [attempt, setAttempt] = useState(() => loadAttempt(user!.id, testId));

  if (!test.data)
    return (
      <main className="mx-auto max-w-2xl space-y-6 p-6 pt-16">
        <Async of={test} notFound="This test isn't available any more.">{() => null}</Async>
        {test.error && <ActionLink href={back} variant="outline">Go back</ActionLink>}
      </main>
    );

  const { data } = test;
  if (!data.questions.length)
    return (
      <main className="mx-auto max-w-lg space-y-4 p-6 pt-24 text-center">
        <h1 className="font-display text-2xl font-bold">{data.title} has no questions yet</h1>
        <p className="text-muted-foreground">Try another paper while this one is being prepared.</p>
        <ActionLink href={back}>Go back</ActionLink>
      </main>
    );

  if (!attempt)
    return (
      <Intro
        test={data}
        back={back}
        onStart={() => {
          const fresh: Attempt = {
            testId,
            title: data.title,
            startedAt: Date.now(),
            endsAt: data.duration > 0 ? Date.now() + data.duration * 60_000 : null,
            index: 0,
            answers: {},
            drawings: {},
          };
          saveAttempt(user!.id, fresh);
          setAttempt(fresh);
          if (classId) logActivity(classId, "assignment_opened", testId);
        }}
      />
    );

  return <Sitting test={data} start={attempt} userId={user!.id} classId={classId} back={back} />;
}

/** Lets the teacher see engagement. Never gets in the student's way if it fails. */
function logActivity(classId: string, eventType: string, testId: string) {
  api(`/classrooms/${classId}/activity/log`, { method: "POST", body: { eventType, metadata: { testId } } }).catch(() => {});
}

function Intro({ test, back, onStart }: { test: Test; back: string; onStart: () => void }) {
  const marks = test.questions.reduce((n, q) => n + q.marks, 0);
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 p-6">
      <div className="space-y-2">
        <p className="text-muted-foreground">{test.subject}</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-balance">{test.title}</h1>
      </div>
      <dl className="grid grid-cols-3 divide-x rounded-2xl border bg-card text-center">
        {[
          ["Questions", test.questions.length],
          ["Marks", marks],
          ["Minutes", test.duration > 0 ? test.duration : "No limit"],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
        {test.duration > 0 && <li>The clock starts when you press Start and keeps running if you leave.</li>}
        <li>Your answers are saved on this device as you go.</li>
        {test.duration > 0 && <li>When time runs out, your answers are handed in for you.</li>}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button className="h-12 rounded-xl px-8 text-base font-semibold" onClick={onStart}>Start test</Button>
        <ActionLink href={back} variant="outline" className="h-12">Not now</ActionLink>
      </div>
    </main>
  );
}

function Sitting({ test, start, userId, classId, back }: { test: Test; start: Attempt; userId: string; classId: string | null; back: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(start);
  const [now, setNow] = useState(() => Date.now());
  const [dialog, setDialog] = useState<"leave" | "submit" | "sheet" | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [storageFull, setStorageFull] = useState(false);
  const busy = useRef(false);
  const uploaded = useRef(new Map<string, string>());

  const { questions } = test;
  const index = Math.min(attempt.index, questions.length - 1);
  const q = questions[index];
  const secondsLeft = attempt.endsAt === null ? null : Math.max(0, Math.ceil((attempt.endsAt - now) / 1000));
  const timeUp = secondsLeft === 0;

  const update = (change: Partial<Attempt>) => {
    const next = { ...attempt, ...change };
    setAttempt(next);
    setStorageFull(!saveAttempt(userId, next));
  };
  const goTo = (i: number) => {
    update({ index: i });
    setDialog(null);
    window.scrollTo({ top: 0 });
  };

  const isAnswered = (question: Question) => {
    if (isDrawn(question.type)) return !!attempt.drawings[question.id];
    const a = attempt.answers[question.id];
    if (question.type === "DIAGRAM_LABEL") return parseJson<{ label: string }[]>(a, []).some((l) => l.label.trim());
    return !!a?.trim();
  };
  const blank = questions.filter((x) => !isAnswered(x) && !isOptional(x));

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    setProblem("");
    try {
      const answers = [];
      for (const question of questions.filter(isAnswered)) {
        const drawing = attempt.drawings[question.id];
        if (!isDrawn(question.type)) {
          answers.push({ questionId: question.id, answer: attempt.answers[question.id] });
          continue;
        }
        // Kept so that a retry doesn't upload the same picture again.
        let url = uploaded.current.get(drawing);
        if (!url) {
          ({ url } = await api<{ url: string }>("/tests/upload-canvas", { method: "POST", body: { base64Image: drawing } }));
          uploaded.current.set(drawing, url);
        }
        answers.push({ questionId: question.id, answer: "IMAGE_SUBMISSION", imageUrl: url });
      }
      const { data } = await api<{ data: { submissionId: string } }>(`/tests/${test.id}/submit`, { method: "POST", body: { answers } });
      clearAttempt(userId, test.id);
      if (classId) logActivity(classId, "assignment_submitted", test.id);
      router.replace(`/student/progress/results/${data.submissionId}`);
    } catch (e) {
      setProblem(errorMessage(e));
      setSending(false);
      busy.current = false;
    }
  }

  const onTick = useEffectEvent(() => {
    setNow(Date.now());
    // Once only: if it fails, the student decides when to try again.
    if (attempt.endsAt !== null && Date.now() >= attempt.endsAt && !problem) void submit();
  });
  useEffect(() => {
    const id = setInterval(onTick, 1000);
    return () => clearInterval(id);
  }, []);

  if (sending || timeUp)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        {problem ? (
          <>
            <h1 className="font-display text-2xl font-bold">Your answers haven&apos;t been handed in yet</h1>
            <Notice>{problem} Your answers are still saved on this device.</Notice>
            <Button className="h-11 rounded-xl px-6 font-semibold" onClick={() => void submit()}>Hand in again</Button>
          </>
        ) : (
          <div role="status" className="space-y-4">
            <LoaderCircle className="mx-auto size-7 animate-spin text-muted-foreground" aria-hidden />
            <h1 className="font-display text-2xl font-bold">{timeUp ? "Time's up. Handing in your answers" : "Marking your answers"}</h1>
            <p className="text-muted-foreground">Written answers can take up to a minute. Keep this page open.</p>
          </div>
        )}
      </main>
    );

  const sheet = (
    <ol className="grid grid-cols-5 gap-2">
      {questions.map((x, i) => (
        <li key={x.id}>
          <button
            type="button"
            onClick={() => goTo(i)}
            aria-current={i === index ? "step" : undefined}
            aria-label={`Question ${i + 1}, ${isAnswered(x) ? "answered" : "not answered"}`}
            className={cn(
              "flex h-10 w-full items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-ring",
              i === index && "bg-muted",
            )}
          >
            <Bubble shaded={isAnswered(x)} className="h-6 w-10 text-xs tabular-nums">{i + 1}</Bubble>
          </button>
        </li>
      ))}
    </ol>
  );
  const answeredCount = questions.filter(isAnswered).length;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
        <Button variant="ghost" size="icon-lg" aria-label="Leave test" onClick={() => setDialog("leave")}><X aria-hidden /></Button>
        <p className="min-w-0 flex-1 truncate font-display font-semibold">{test.title}</p>
        {secondsLeft !== null && (
          <p
            role="timer"
            className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold tabular-nums", secondsLeft <= LOW_TIME && "border-destructive bg-destructive/10")}
          >
            <Clock className="size-4" aria-hidden />
            <span className="sr-only">Time left </span>
            {clock(secondsLeft)}
          </p>
        )}
        <Button className="hidden h-10 rounded-xl px-5 font-semibold sm:flex" onClick={() => setDialog("submit")}>Hand in</Button>
      </header>
      <p className="sr-only" aria-live="polite">{secondsLeft !== null && secondsLeft <= LOW_TIME ? "Less than 5 minutes left" : ""}</p>

      <div className="mx-auto grid max-w-5xl gap-10 px-4 pt-6 pb-32 sm:px-6 lg:grid-cols-[1fr_17rem]">
        <main className="min-w-0 space-y-6">
          <div className="flex items-baseline justify-between gap-4 text-sm text-muted-foreground">
            <h1>Question {index + 1} of {questions.length}</h1>
            <p>{plural(q.marks, "mark")}{isOptional(q) && ", optional"}</p>
          </div>
          <QuestionText q={q} />
          <AnswerInput
            key={q.id}
            q={q}
            value={attempt.answers[q.id] ?? ""}
            drawing={attempt.drawings[q.id]}
            onAnswer={(v) => update({ answers: { ...attempt.answers, [q.id]: v } })}
            onDraw={(png) => {
              const drawings = { ...attempt.drawings };
              if (png) drawings[q.id] = png;
              else delete drawings[q.id];
              update({ drawings });
            }}
          />
          {storageFull && (
            <p role="status" className="text-sm text-muted-foreground">
              This device can&apos;t save your latest answers. Don&apos;t refresh or close this page before you hand in.
            </p>
          )}
        </main>
        <aside aria-label="Answer sheet" className="hidden lg:block">
          <div className="sticky top-24 space-y-4 rounded-2xl border bg-card p-5">
            <p className="font-display font-semibold">Answer sheet</p>
            <div className="max-h-[55dvh] overflow-y-auto">{sheet}</div>
            <p className="text-sm text-muted-foreground">{answeredCount} of {questions.length} answered</p>
          </div>
        </aside>
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Button variant="outline" className="h-11 rounded-xl px-5" disabled={index === 0} onClick={() => goTo(index - 1)}>Previous</Button>
          <Button variant="ghost" className="h-11 rounded-xl px-3 lg:hidden" onClick={() => setDialog("sheet")}>
            {answeredCount} of {questions.length} answered
          </Button>
          {index < questions.length - 1 ? (
            <Button className="h-11 rounded-xl px-6 font-semibold" onClick={() => goTo(index + 1)}>Next</Button>
          ) : (
            <Button className="h-11 rounded-xl px-6 font-semibold" onClick={() => setDialog("submit")}>Finish</Button>
          )}
        </div>
      </footer>

      <Modal open={dialog === "sheet"} onClose={() => setDialog(null)} title="Answer sheet" description="Shaded questions have an answer.">
        {sheet}
        <Button className="h-11 w-full rounded-xl font-semibold" onClick={() => setDialog("submit")}>Hand in</Button>
      </Modal>
      <Modal
        open={dialog === "leave"}
        onClose={() => setDialog(null)}
        title="Leave this test?"
        description={`Your answers stay saved on this device.${secondsLeft === null ? "" : " The clock keeps running while you're away."}`}
      >
        <div className="flex gap-3">
          <Button className="h-11 flex-1 rounded-xl font-semibold" onClick={() => setDialog(null)}>Keep going</Button>
          <Button render={<Link href={back} />} nativeButton={false} variant="outline" className="h-11 flex-1 rounded-xl">Leave</Button>
        </div>
      </Modal>
      <Modal
        open={dialog === "submit"}
        onClose={() => setDialog(null)}
        title="Hand in your answers?"
        description={blank.length ? `${plural(blank.length, "question")} still blank. You can't change answers after handing in.` : "Every question is answered. You can't change answers after handing in."}
      >
        <div className="flex flex-wrap gap-3">
          <Button className="h-11 flex-1 rounded-xl font-semibold" onClick={() => void submit()}>Hand in</Button>
          {blank.length > 0 && (
            <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => goTo(questions.indexOf(blank[0]))}>Go to first blank</Button>
          )}
        </div>
        {problem && <Notice>{problem} Your answers are still saved on this device.</Notice>}
      </Modal>
    </div>
  );
}

function QuestionText({ q }: { q: Question }) {
  return (
    <div className="space-y-5">
      {(q.section || q.instruction) && (
        <div className="space-y-1 border-l-4 border-primary pl-4 text-sm">
          {q.section && <p className="font-semibold">{q.section}</p>}
          <RichText text={q.instruction} className="text-muted-foreground" />
        </div>
      )}
      {q.passage && (
        <details open className="rounded-2xl border bg-card p-5">
          <summary className="cursor-pointer font-display font-semibold">{q.passage.title || "Passage"}</summary>
          <RichText text={q.passage.content} className="mt-3 leading-relaxed" />
          {q.passage.imageUrl && <Picture src={q.passage.imageUrl} alt="Picture for the passage" className="mt-3 rounded-xl bg-white" />}
        </details>
      )}
      <RichText text={q.context} className="text-muted-foreground" />
      <RichText text={q.prompt} className="text-lg leading-relaxed" />
      {q.imageUrl && <Picture src={q.imageUrl} alt="Diagram for this question" className="max-h-[28rem] rounded-xl border bg-white" />}
    </div>
  );
}

const fieldClass =
  "w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function AnswerInput({
  q,
  value,
  drawing,
  onAnswer,
  onDraw,
}: {
  q: Question;
  value: string;
  drawing?: string;
  onAnswer: (v: string) => void;
  onDraw: (png: string | null) => void;
}) {
  if (isDrawn(q.type)) return <DrawPad value={drawing} onChange={onDraw} />;

  if (q.type === "MCQ" || q.type === "TRUE_FALSE") {
    const options = q.options.length && q.type === "MCQ" ? q.options : [{ letter: "True", text: "True" }, { letter: "False", text: "False" }];
    return (
      <fieldset className="space-y-3">
        <legend className="sr-only">Choose one answer</legend>
        {options.map((o) => {
          const chosen = value === o.letter;
          return (
            <label
              key={o.letter}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl border px-4 py-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/60",
                chosen ? "border-foreground/60 bg-card" : "hover:border-foreground/30",
              )}
            >
              <input type="radio" name={q.id} checked={chosen} onChange={() => onAnswer(o.letter)} className="sr-only" />
              <Bubble shaded={chosen} className="h-7 w-11 text-xs">{o.letter[0]}</Bubble>
              <RichText text={o.text} inline className="min-w-0 flex-1" />
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (q.type === "DIAGRAM_LABEL") {
    const markers = parseJson<{ id: string | number }[]>(q.labelMarkers, []);
    const labels = parseJson<{ id: string | number; label: string }[]>(value, []);
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {markers.map((m, i) => (
          <label key={m.id} className="flex items-center gap-3">
            <Bubble className="h-7 w-11 text-xs">{i + 1}</Bubble>
            <input
              className={fieldClass}
              aria-label={`Label ${i + 1}`}
              value={labels.find((l) => l.id === m.id)?.label ?? ""}
              onChange={(e) =>
                onAnswer(
                  JSON.stringify(
                    markers.map(({ id }) => ({ id, label: id === m.id ? e.target.value : (labels.find((l) => l.id === id)?.label ?? "") })),
                  ),
                )
              }
            />
          </label>
        ))}
      </div>
    );
  }

  if (q.type === "FILL_GAP") return <input aria-label="Your answer" className={fieldClass} value={value} onChange={(e) => onAnswer(e.target.value)} />;

  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <div className="space-y-2">
      <textarea aria-label="Your answer" rows={q.type === "ESSAY" ? 14 : 6} className={cn(fieldClass, "leading-relaxed")} value={value} onChange={(e) => onAnswer(e.target.value)} />
      <p className="text-right text-sm text-muted-foreground tabular-nums">{plural(words, "word")}</p>
    </div>
  );
}
