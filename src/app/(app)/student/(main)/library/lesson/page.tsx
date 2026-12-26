"use client";

import { LoaderCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ActionLink, Async, PageHeader, Section, cardClass } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { QuickQuestion, RevealQuestion } from "@/components/app/student/quick-question";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { parseJson } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Lesson = {
  id: string;
  subject: string;
  topicName: string;
  level: string;
  aiGeneratedContent: string;
  examples: string | null;
  keyPoints: string | null;
  estimatedMinutes: number;
  practiceQuestions: { id: string; question: string; options: string | null; correctAnswer: string; explanation: string }[];
};

export default function LessonPage() {
  const params = useSearchParams();
  const subject = params.get("subject") ?? "";
  const topic = params.get("topic") ?? "";
  const level = params.get("level") ?? "JHS";
  const lesson = useApi<Lesson>(subject && topic ? `/topics/lesson?${new URLSearchParams({ subject, topicName: topic, level })}` : null);

  if (!subject || !topic)
    return <PageHeader title="Which topic?" action={<ActionLink href="/student/library?tab=ai">Choose a lesson</ActionLink>} />;
  if (lesson.loading)
    return (
      <div role="status" className="mx-auto max-w-md space-y-4 py-20 text-center">
        <LoaderCircle className="mx-auto size-7 animate-spin text-muted-foreground" aria-hidden />
        <h1 className="font-display text-2xl font-bold text-balance">Opening your lesson on {topic}</h1>
        <p className="text-muted-foreground">If nobody has studied this topic yet, the AI tutor writes it now. That can take a minute or two.</p>
      </div>
    );
  return (
    <Async of={lesson.status && lesson.status >= 500 ? { ...lesson, error: "The AI tutor couldn't write this lesson just now. Try again in a moment." } : lesson}>
      {(l) => <LessonView l={l} />}
    </Async>
  );
}

function LessonView({ l }: { l: Lesson }) {
  const [round, setRound] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const points = parseJson<string[]>(l.keyPoints, []);
  const examples = parseJson<{ title: string; content: string }[]>(l.examples, []);
  const questions = l.practiceQuestions.map((q) => ({ ...q, choices: Object.entries(parseJson<Record<string, string>>(q.options, {})) }));
  const markable = questions.filter((q) => q.choices.length).length;
  const right = marks.filter(Boolean).length;

  return (
    <div className="max-w-3xl space-y-10">
      <PageHeader title={l.topicName} back={{ href: "/student/library?tab=ai", label: "AI lessons" }} action={questions.length > 0 && <a href="#practice" className="rounded-sm font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Skip to questions</a>}>
        {l.subject}, about {l.estimatedMinutes} minutes. Written by AI, so check anything that looks wrong with your teacher.
      </PageHeader>
      {points.length > 0 && (
        <div className={cn(cardClass, "space-y-3")}>
          <h2 className="font-display text-xl font-semibold">Key points</h2>
          <ul className="list-disc space-y-1.5 pl-5">{points.map((p, i) => <li key={i}><RichText text={p} inline /></li>)}</ul>
        </div>
      )}
      <RichText text={l.aiGeneratedContent} className="text-[1.05rem] leading-relaxed" />
      {examples.length > 0 && (
        <Section title="Worked examples">
          {examples.map((x, i) => (
            <div key={i} className={cn(cardClass, "space-y-2")}>
              <h3 className="font-semibold">{x.title}</h3>
              <RichText text={x.content} />
            </div>
          ))}
        </Section>
      )}
      {questions.length > 0 && (
        <div id="practice" className="scroll-mt-20">
          <Section title="Check yourself" action={<span className="text-sm text-muted-foreground tabular-nums">{marks.length ? `${right} of ${marks.length} correct` : ""}</span>}>
            <p className="text-muted-foreground">These don&apos;t count towards your grades. They help us spot topics you need to work on.</p>
            <ol key={round} className="space-y-4">
              {questions.map((q, i) =>
                q.choices.length ? (
                  <QuickQuestion
                    key={q.id}
                    n={i + 1}
                    question={q.question}
                    options={q.choices}
                    correct={q.correctAnswer}
                    explanation={q.explanation}
                    onAnswer={(isCorrect) => {
                      setMarks((m) => [...m, isCorrect]);
                      // Feeds the topic list on the progress page; losing one is harmless.
                      api("/library/track", { method: "POST", body: { subject: l.subject, topicName: l.topicName, level: l.level, isCorrect } }).catch(() => {});
                    }}
                  />
                ) : (
                  <RevealQuestion key={q.id} n={i + 1} question={q.question} answer={`${q.correctAnswer}\n\n${q.explanation}`} />
                ),
              )}
            </ol>
            {markable > 0 && marks.length === markable && (
              <div className={cn(cardClass, "flex flex-wrap items-center justify-between gap-4")}>
                <p className="font-display text-lg font-semibold">You got {right} of {markable} correct</p>
                <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => { setMarks([]); setRound(round + 1); }}>Try them again</Button>
              </div>
            )}
          </Section>
        </div>
      )}
    </div>
  );
}
