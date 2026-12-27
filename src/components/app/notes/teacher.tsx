"use client";

import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RichText } from "@/components/app/rich-text";
import { Async, Empty, cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import type { LessonStatus, NotesLesson, Review, TeacherGuide } from "@/lib/app/notes";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h2 className="font-display text-xl font-semibold">{title}</h2>
    {children}
  </section>
);

/** For the teacher only: how to run the lesson, and where it comes from in the syllabus. */
export function TeachingGuide({ lesson, guide: g }: { lesson: NotesLesson; guide: TeacherGuide }) {
  return (
    <div className="max-w-3xl space-y-8 leading-relaxed">
      <div className={cardClass}>
        <p className="text-sm text-muted-foreground">Syllabus indicator <span className="tabular-nums">{g.code}</span></p>
        <p className="font-medium">{g.indicator}</p>
        <Link href={`/teacher/syllabus/${lesson.subject}?class=${lesson.class}&at=${g.at}`} className="mt-2 inline-block font-semibold text-brand-ink underline underline-offset-4">Open in the syllabus</Link>
      </div>
      <Part title="How to start"><p><RichText text={g.start} inline /></p></Part>
      <Part title={`Lesson plan, ${lesson.minutes} minutes`}>
        <ol className="divide-y rounded-2xl border">
          {g.plan.map(([time, what], i) => <li key={i} className="flex gap-4 px-4 py-3"><span className="w-16 shrink-0 font-semibold tabular-nums">{time}</span><RichText text={what} inline /></li>)}
        </ol>
      </Part>
      <Part title="Mistakes to watch for"><ul className="list-disc space-y-2 pl-6">{g.watch.map((w, i) => <li key={i}><RichText text={w} inline /></li>)}</ul></Part>
      <Part title="For learners who need more help"><p><RichText text={g.support} inline /></p></Part>
      <Part title="For learners who finish early"><p><RichText text={g.stretch} inline /></p></Part>
      {g.noKit && <Part title="If you don't have the materials"><p><RichText text={g.noKit} inline /></p></Part>}
    </div>
  );
}

const VERDICTS = { GOOD: "Ready to teach", CHANGE: "Needs a change" } as const;

export function LessonReviews({ path, status }: { path: string; status?: LessonStatus }) {
  const reviews = useApi<Review[]>(path);
  return (
    <div className="max-w-3xl space-y-6">
      <p className="text-muted-foreground">
        {status === "review" ? "Students can't see this lesson yet. Your review helps decide when it is ready." : "Students can see this lesson. Tell us if anything is wrong, unclear or missing."}
      </p>
      <Async of={reviews} rows={2}>
        {(all) => {
          const mine = all.find((r) => r.mine);
          return (
            <>
              <ReviewForm key={mine?.updatedAt ?? "new"} path={path} mine={mine} onSaved={reviews.reload} />
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold">What teachers say</h2>
                {all.length ? (
                  <ul className="space-y-3">
                    {all.map((r) => (
                      <li key={r.id} className={cn(cardClass, "space-y-1")}>
                        <p className="font-semibold">{VERDICTS[r.verdict]}</p>
                        {r.comment && <p className="whitespace-pre-line">{r.comment}</p>}
                        <p className="text-sm text-muted-foreground">{[r.mine ? "You" : r.by, r.school, new Date(r.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })].filter(Boolean).join(", ")}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty icon={MessageSquare} title="No reviews yet">Be the first to say what you think.</Empty>
                )}
              </section>
            </>
          );
        }}
      </Async>
    </div>
  );
}

function ReviewForm({ path, mine, onSaved }: { path: string; mine?: Review; onSaved: () => void }) {
  const [verdict, setVerdict] = useState<Review["verdict"] | "">(mine?.verdict ?? "");
  const [comment, setComment] = useState(mine?.comment ?? "");
  const { pending, error, send } = useSend();
  const needsComment = verdict === "CHANGE" && !comment.trim();
  return (
    <form className={cn(cardClass, "space-y-4")} onSubmit={send(() => api(path, { method: "PUT", body: { verdict, comment } }), onSaved)}>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-display text-lg font-semibold">{mine ? "Your review" : "Review this lesson"}</legend>
        {(Object.keys(VERDICTS) as Review["verdict"][]).map((v) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border bg-background px-4 has-checked:border-foreground/50">
            <input type="radio" name="verdict" value={v} checked={verdict === v} onChange={() => setVerdict(v)} className="size-4 accent-foreground" />
            {VERDICTS[v]}
          </label>
        ))}
      </fieldset>
      <label className="block space-y-2">
        <span className="font-medium">{verdict === "CHANGE" ? "What should be changed?" : "Comment (optional)"}</span>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} rows={4} className="w-full rounded-xl border border-input bg-background px-4 py-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
      </label>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button type="submit" className="h-11 rounded-xl px-6 font-semibold" disabled={!verdict || needsComment || pending}>{pending ? "Saving" : mine ? "Update review" : "Send review"}</Button>
    </form>
  );
}
