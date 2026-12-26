"use client";

import { Check, Clock, Minus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Bubble } from "@/components/app/bubble";
import { Choices, Notice } from "@/components/app/form";
import { Meter, PageHeader, cardClass } from "@/components/app/page";
import { Picture } from "@/components/app/picture";
import { RichText } from "@/components/app/rich-text";
import { Explain } from "@/components/app/student/explain";
import { lessonHref, parseJson, percent, plural, shortDate } from "@/lib/app/format";
import { type Question, isDrawn } from "@/lib/app/student";
import { cn } from "@/lib/utils";

type Answer = {
  id: string;
  userResponse: string;
  isCorrect: boolean | null;
  points: number | null;
  aiFeedback: string | null;
  answerFileUrl: string | null;
  needsReview: boolean;
  teacherScore: number | null;
  teacherFeedback: string | null;
  question: Question & { correctAnswer: string | null; explanation: string | null };
};
export type Result = {
  id: string;
  userId: string;
  testId: string;
  score: number;
  maxScore: number;
  grade: string;
  status: string;
  createdAt: string;
  test: { title: string; subject: string; level: string };
  answers: Answer[];
};

const marksFor = (a: Answer) => a.teacherScore ?? a.points ?? 0;
/** Blank answers can't gain marks, so they aren't shown as waiting even if they are in the review queue. */
const isWaiting = (a: Answer) => a.needsReview && !!(a.userResponse.trim() || a.answerFileUrl);
const FILTERS = ["All", "Lost marks", "Full marks"] as const;

/** A marked test. Pass `child` when a parent is reading it: the wording changes and the study tools are left out. */
export function ResultView({
  r,
  back,
  action,
  child,
  summary,
}: {
  r: Result;
  back: { href: string; label: string };
  action?: React.ReactNode;
  child?: string;
  /** Shown between the score and the answers. */
  summary?: React.ReactNode;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const waiting = r.answers.filter(isWaiting).length;
  const answers = r.answers
    .toSorted((a, b) => a.question.order - b.question.order)
    .map((a, i) => ({ a, n: i + 1 }));
  const shown = answers.filter(({ a }) => {
    if (filter === "All") return true;
    const full = marksFor(a) >= a.question.marks;
    return filter === "Full marks" ? full : !full && !isWaiting(a);
  });
  const pct = percent(r.score, r.maxScore);

  return (
    <div className="space-y-8">
      <PageHeader
        title={r.test.title}
        back={back}
        action={action}
      >
        {child && `${child}, `}{r.test.subject}, {shortDate(r.createdAt)}
      </PageHeader>

      <div className={cn(cardClass, "space-y-4")}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p>
            <span className="font-display text-5xl font-bold tabular-nums">{r.score}</span>
            <span className="text-xl text-muted-foreground"> out of {r.maxScore}</span>
          </p>
          <p className="text-lg">
            Grade <span className="font-display text-2xl font-bold">{r.grade}</span>
          </p>
        </div>
        <Meter value={pct} label="Score" className="h-3" />
        <p className="text-muted-foreground">{pct}%</p>
        {waiting > 0 && (
          <p className="flex gap-2">
            <Clock className="mt-1 size-4 shrink-0" aria-hidden />
            {plural(waiting, "answer")} still to be marked, so {child ? "the" : "your"} score may go up.
          </p>
        )}
      </div>

      {summary}

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">{child ? `${child}'s answers` : "Your answers"}</h2>
        <Choices label="Show" options={FILTERS} value={filter} onToggle={setFilter} />
        {shown.length ? (
          <ol className="space-y-4">
            {shown.map(({ a, n }) => <AnswerCard key={a.id} a={a} n={n} test={r.test} child={child} />)}
          </ol>
        ) : (
          <Notice tone="success">{filter === "Lost marks" ? `${child ?? "You"} didn't lose any marks.` : "No answers here yet. Look through the ones that lost marks."}</Notice>
        )}
      </section>
    </div>
  );
}

function AnswerCard({ a, n, test, child }: { a: Answer; n: number; test: Result["test"]; child?: string }) {
  const { question: q } = a;
  const got = marksFor(a);
  const full = got >= q.marks;
  const [Icon, tone] = isWaiting(a) ? [Clock, "text-muted-foreground"] : full ? [Check, "text-success"] : got > 0 ? [Minus, "text-muted-foreground"] : [X, "text-destructive"];
  return (
    <li className={cn(cardClass, "space-y-5")}>
      <div className="flex items-center justify-between gap-4 text-sm">
        <h3 className="font-semibold">Question {n}</h3>
        <p className="flex items-center gap-1.5">
          <Icon className={cn("size-4", tone)} aria-hidden />
          {isWaiting(a) ? "Waiting to be marked" : `${got} of ${plural(q.marks, "mark")}`}
        </p>
      </div>
      <RichText text={q.prompt} />
      {q.imageUrl && <Picture src={q.imageUrl} alt="Diagram for this question" className="max-h-80 rounded-xl border bg-white" />}

      <Response a={a} child={child} />

      {q.explanation && (
        <div className="border-l-4 border-primary pl-4">
          <p className="text-sm font-semibold">Why</p>
          <RichText text={q.explanation} />
        </div>
      )}
      {[["Marker's feedback", a.aiFeedback], [child ? "Teacher's feedback" : "Your teacher's feedback", a.teacherFeedback]].map(
        ([label, text]) =>
          text && (
            <div key={label}>
              <p className="text-sm font-semibold">{label}</p>
              <RichText text={text} />
            </div>
          ),
      )}
      {!child && <Explain questionId={q.id} />}
      {!full && q.topic && (
        <p className="text-sm">
          Topic:{" "}
          {child ? q.topic : <Link href={lessonHref(test.subject, q.topic, test.level)} className="rounded-sm font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
            Study {q.topic}
          </Link>}
        </p>
      )}
    </li>
  );
}

function Response({ a, child }: { a: Answer; child?: string }) {
  const { question: q, userResponse } = a;
  const theirs = child ? `${child}'s answer` : "Your answer";
  const blank = child ? "Left blank." : "You left this blank.";
  if (q.type === "MCQ")
    return (
      <div className="space-y-2">
        <ul className="space-y-2">
          {q.options.toSorted((x, y) => x.letter.localeCompare(y.letter)).map((o) => {
            const chosen = o.letter === userResponse;
            const correct = o.letter === q.correctAnswer;
            return (
              <li key={o.letter} className={cn("flex items-center gap-3 rounded-xl px-3 py-2", correct && "bg-success/10", chosen && !correct && "bg-destructive/10")}>
                <Bubble shaded={chosen}>{o.letter}</Bubble>
                <RichText text={o.text} inline className="min-w-0 flex-1" />
                {(chosen || correct) && (
                  <span className="shrink-0 text-sm font-medium">{chosen ? (correct ? `${theirs}, correct` : theirs) : "Correct answer"}</span>
                )}
              </li>
            );
          })}
        </ul>
        {!userResponse && <p className="text-sm text-muted-foreground">{blank}</p>}
      </div>
    );

  if (isDrawn(q.type))
    return a.answerFileUrl ? (
      <Picture src={a.answerFileUrl} alt={child ? "Drawn answer" : "Your drawn answer"} className="max-h-96 rounded-xl border bg-white" />
    ) : (
      <p className="text-sm text-muted-foreground">{blank}</p>
    );

  const yours =
    q.type === "DIAGRAM_LABEL"
      ? parseJson<{ label: string }[]>(userResponse, []).map((l, i) => `${i + 1}. ${l.label || "blank"}`).join("\n")
      : userResponse;
  const expected =
    q.type === "DIAGRAM_LABEL"
      ? parseJson<{ expectedLabel: string }[]>(q.labelMarkers, []).map((m, i) => `${i + 1}. ${m.expectedLabel}`).join("\n")
      : q.correctAnswer;
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <div>
        <dt className="text-sm font-semibold">{theirs}</dt>
        <dd className="break-words whitespace-pre-line">{yours || <span className="text-muted-foreground">Left blank</span>}</dd>
      </div>
      {expected && (
        <div>
          <dt className="text-sm font-semibold">{q.type === "TRUE_FALSE" || q.type === "DIAGRAM_LABEL" ? "Correct answer" : "Model answer"}</dt>
          <dd><RichText text={expected} /></dd>
        </div>
      )}
    </dl>
  );
}
