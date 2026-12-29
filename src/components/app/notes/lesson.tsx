"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { RichText } from "@/components/app/rich-text";
import { Async, PageHeader, Tabs, cardClass, rowLinkClass } from "@/components/app/page";
import { QuickQuestion, RevealQuestion } from "@/components/app/student/quick-question";
import { courseHref, type NotesLesson } from "@/lib/app/notes";
import type { Area } from "@/lib/app/routes";
import { StudyPanel } from "@/components/app/study/panel";
import { FrenchVoiceNote } from "@/components/app/study/speak-button";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { LessonBlock } from "./blocks";
import { LessonFigure, SolutionSteps } from "./solution";
import { LessonReviews, TeachingGuide } from "./teacher";

export function LessonPage({ area }: { area: Area }) {
  const { subject, cls, lesson: id } = useParams<{ subject: string; cls: string; lesson: string }>();
  const tab = useSearchParams().get("tab") ?? "lesson";
  const path = `/notes/${subject}/${cls}/${id}`;
  const lesson = useApi<NotesLesson>(path);
  const base = `${courseHref(area, subject, Number(cls))}/${id}`;
  return (
    <Async of={lesson} rows={6} notFound="This lesson isn't available.">
      {(l) => (
        <div className="space-y-6">
          <PageHeader title={l.title} back={{ href: courseHref(area, subject, Number(cls)), label: `${l.subjectName}, ${l.className}` }}><RichText text={l.intro} inline /></PageHeader>
          {l.teacher && (
            <Tabs
              label="Lesson views"
              items={[
                { label: "What students see", href: base, current: tab === "lesson" },
                { label: "Teaching guide", href: `${base}?tab=guide`, current: tab === "guide" },
                { label: "Review", href: `${base}?tab=review`, current: tab === "review" },
              ]}
            />
          )}
          {l.teacher && tab === "guide" ? <TeachingGuide lesson={l} guide={l.teacher} /> : l.teacher && tab === "review" ? <LessonReviews path={`${path}/reviews`} status={l.status} /> : (
            <div data-wide className="items-start gap-8 xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] min-[85rem]:grid-cols-[minmax(0,1fr)_25rem] 2xl:grid-cols-[minmax(0,48rem)_minmax(0,1fr)]">
              <LessonBody lesson={l} area={area} />
              <StudyPanel key={l.id} lesson={l} area={area} />
            </div>
          )}
        </div>
      )}
    </Async>
  );
}

function LessonBody({ lesson: l, area }: { lesson: NotesLesson; area: Area }) {
  const href = (id: string) => `${courseHref(area, l.subject, l.class)}/${id}`;
  return (
    <article className="max-w-3xl space-y-6 text-[1.05rem] leading-relaxed">
      {l.subject === "french" && <FrenchVoiceNote />}
      {l.blocks.map((b, i) => <LessonBlock key={i} block={b} />)}

      <section className="space-y-4 pt-4">
        <h2 className="font-display text-2xl font-semibold">Key words</h2>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {l.words.map((w) => <div key={w.term}><dt className="font-semibold">{w.term}</dt><dd><RichText text={w.meaning} inline /></dd></div>)}
        </dl>
      </section>

      <section className="space-y-4 pt-4">
        <h2 className="font-display text-2xl font-semibold">Check yourself</h2>
        <p className="text-muted-foreground">Try each one on your own before you look at the answer.</p>
        <ol className="space-y-4">
          {l.questions.map((q, i) => {
            const more = {
              picture: q.figure && <LessonFigure figure={q.figure} />,
              solution: q.steps && <><SolutionSteps steps={q.steps} />{q.solutionFigure && <LessonFigure figure={q.solutionFigure} />}</>,
            };
            return q.options ? (
              <QuickQuestion key={i} n={i + 1} question={q.q} options={q.options.map((o, k): [string, string] => ["ABCDE"[k], o])} correct={"ABCDE"[q.answer]} explanation={q.why} {...more} />
            ) : (
              <RevealQuestion key={i} n={i + 1} question={q.q} answer={q.answer} {...more} />
            );
          })}
        </ol>
      </section>

      <nav aria-label="Lessons" className="grid gap-3 pt-4 text-base sm:grid-cols-2">
        {l.previous && <Link href={href(l.previous.id)} className={cn(cardClass, rowLinkClass, "flex items-center gap-3")}><ArrowLeft className="size-4 shrink-0" aria-hidden /><span><span className="block text-sm text-muted-foreground">Previous lesson</span>{l.previous.title}</span></Link>}
        {l.next && <Link href={href(l.next.id)} className={cn(cardClass, rowLinkClass, "flex items-center justify-end gap-3 text-right sm:col-start-2")}><span><span className="block text-sm text-muted-foreground">Next lesson</span>{l.next.title}</span><ArrowRight className="size-4 shrink-0" aria-hidden /></Link>}
      </nav>
    </article>
  );
}

