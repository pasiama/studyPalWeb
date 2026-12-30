"use client";

import { Clock, LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { ActionLink, Async } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { type Attempt, clearAttempt, loadAttempt, saveAttempt } from "@/lib/app/exam-attempt";
import { parseJson, plural } from "@/lib/app/format";
import { type Question, isDrawn, isOptional } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { PaperQuestion, ShadingSheet, isShaded, optionId, questionId } from "./exam-paper";

type Test = {
  id: string;
  title: string;
  subject: string;
  year: number | null;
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
  const back = classId ? `/student/classrooms/${classId}?tab=assignments` : test.data?.year ? "/student/past-questions" : "/student/practice";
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
        {test.questions.some(isShaded) && <li>Answer objective questions on the shading sheet, not on the question.</li>}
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
  const { user } = useAuth();
  const [attempt, setAttempt] = useState(start);
  const [now, setNow] = useState(() => Date.now());
  const [dialog, setDialog] = useState<"leave" | "submit" | "sheet" | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [storageFull, setStorageFull] = useState(false);
  const busy = useRef(false);
  const uploaded = useRef(new Map<string, string>());

  const { questions } = test;
  const secondsLeft = attempt.endsAt === null ? null : Math.max(0, Math.ceil((attempt.endsAt - now) / 1000));
  const timeUp = secondsLeft === 0;

  const update = (change: Partial<Attempt>) => {
    const next = { ...attempt, ...change };
    setAttempt(next);
    setStorageFull(!saveAttempt(userId, next));
  };
  const setAnswer = (id: string, value: string) => update({ answers: { ...attempt.answers, [id]: value } });
  const setDrawing = (id: string, png: string | null) => {
    const drawings = { ...attempt.drawings };
    if (png) drawings[id] = png;
    else delete drawings[id];
    update({ drawings });
  };

  const scrollTo = (elementId: string, block: ScrollLogicalPosition) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(elementId)?.scrollIntoView({ block, behavior: still ? "auto" : "smooth" });
  };
  const jumpTo = (question: Question) => {
    setDialog(null);
    // After the dialog has closed and let go of the page.
    requestAnimationFrame(() => scrollTo(questionId(question.id), "start"));
  };
  /** Shading the sheet highlights the option on the paper and brings it into view. */
  const shade = (question: Question, letter: string) => {
    const rubOut = attempt.answers[question.id] === letter;
    setAnswer(question.id, rubOut ? "" : letter);
    if (!rubOut) scrollTo(optionId(question.id, letter), "nearest");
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

  const answeredCount = questions.filter(isAnswered).length;
  const progress = `${answeredCount} of ${questions.length} answered`;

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

      <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:pb-6">
        <main className="min-w-0 space-y-4">
          <h1 className="sr-only">{test.title}: question paper</h1>
          <ol className="divide-y rounded-2xl border bg-card">
            {questions.map((q, i) => (
              <PaperQuestion
                key={q.id}
                q={q}
                previous={questions[i - 1]}
                number={i + 1}
                value={attempt.answers[q.id] ?? ""}
                drawing={attempt.drawings[q.id]}
                onAnswer={(v) => setAnswer(q.id, v)}
                onDraw={(png) => setDrawing(q.id, png)}
                onShade={(letter) => shade(q, letter)}
              />
            ))}
          </ol>
          {storageFull && (
            <p role="status" className="text-sm text-muted-foreground">
              This device can&apos;t save your latest answers. Don&apos;t refresh or close this page before you hand in.
            </p>
          )}
          <Button className="h-12 w-full rounded-xl font-semibold" onClick={() => setDialog("submit")}>Hand in</Button>
        </main>
        <aside aria-label="Shading sheet" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] flex-col rounded-2xl border-2 border-primary/50 bg-card lg:flex">
          <div className="space-y-1 border-b-2 border-primary/50 p-4">
            <p className="font-display text-lg font-bold">{questions.some(isShaded) ? "Shading sheet" : "Answer sheet"}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.name} · {test.subject}</p>
            {questions.some(isShaded) && <p className="text-sm text-muted-foreground">Shade one space for each question. Click it again to rub it out.</p>}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
            <ShadingSheet questions={questions} answers={attempt.answers} isAnswered={isAnswered} onShade={shade} onJump={jumpTo} />
          </div>
          <p className="border-t px-4 py-3 text-sm text-muted-foreground">{progress}</p>
        </aside>
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setDialog("sheet")}>{progress}</Button>
          <Button className="h-11 rounded-xl px-6 font-semibold" onClick={() => setDialog("submit")}>Hand in</Button>
        </div>
      </footer>

      <Modal open={dialog === "sheet"} onClose={() => setDialog(null)} title="Answer sheet" description="Choose a number to go to that question.">
        <div className="max-h-[55dvh] overflow-y-auto">
          <ShadingSheet questions={questions} answers={attempt.answers} isAnswered={isAnswered} onShade={(q, letter) => setAnswer(q.id, attempt.answers[q.id] === letter ? "" : letter)} onJump={jumpTo} />
        </div>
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
            <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => jumpTo(blank[0])}>Go to first blank</Button>
          )}
        </div>
        {problem && <Notice>{problem} Your answers are still saved on this device.</Notice>}
      </Modal>
    </div>
  );
}
