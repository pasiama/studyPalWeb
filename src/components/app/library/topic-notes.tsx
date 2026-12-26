"use client";

import { HelpCircle, KeyRound } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { Async, Empty, PageHeader, Tabs } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { QuickQuestion, RevealQuestion } from "@/components/app/student/quick-question";
import { parseJson } from "@/lib/app/format";
import type { Area } from "@/lib/app/routes";
import { useApi } from "@/lib/app/use-api";

type Point = { id: string; point: string };
type Topic = {
  id: string;
  topic: string;
  strand: string | null;
  subject_id: string;
  subjects: { id: string; name: string };
  class_levels: { name: string };
  lesson_content: { introduction: string | null; summary: string | null } | null;
  learning_objectives: { id: string; objective: string }[];
  definitions: { id: string; term: string; meaning: string }[];
  main_content_sections: { id: string; heading: string; explanation: string; examples_json: unknown; key_points_json: unknown }[];
  characteristics: Point[];
  importance_points: Point[];
  advantages: Point[];
  disadvantages: Point[];
  processes: { id: string; step_number: number; title: string; description: string | null }[];
  activities: {
    id: string;
    title: string;
    objective: string | null;
    materials_json: unknown;
    procedure_json: unknown;
    expected_observation: string | null;
  }[];
  keywords: { id: string; word: string; meaning: string }[];
  applications: { id: string; application: string }[];
};
type RevisionQuestion = {
  id: string;
  question_type: "mcq" | "true_false" | "short_answer" | "theory";
  question: string;
  options_json: unknown;
  correct_answer: string | null;
  explanation: string | null;
  answer_text: string | null;
};

export function TopicNotes({ area }: { area: Area }) {
  const slug = decodeURIComponent(useParams<{ slug: string }>().slug);
  const tab = useSearchParams().get("tab") ?? "notes";
  const topic = useApi<Topic>(`/curriculum/topics/${encodeURIComponent(slug)}`);
  const base = `/${area}/library/topics/${encodeURIComponent(slug)}`;
  return (
    <Async of={topic} rows={5} notFound="These notes aren't available.">
      {(t) => (
        <div className="space-y-6">
          <PageHeader title={t.topic} back={{ href: `/${area}/library/subjects/${t.subjects.id}`, label: t.subjects.name }}>
            {[t.class_levels?.name, t.strand].filter(Boolean).join(", ")}
          </PageHeader>
          <Tabs
            label="Topic views"
            items={[
              { label: "Notes", href: base, current: tab === "notes" },
              { label: "Questions", href: `${base}?tab=questions`, current: tab === "questions" },
              { label: "Key words", href: `${base}?tab=words`, current: tab === "words", count: t.keywords.length },
            ]}
          />
          {tab === "questions" ? <Questions topicId={t.id} /> : tab === "words" ? <Words words={t.keywords} /> : <Notes t={t} />}
        </div>
      )}
    </Async>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function List({ items, ordered }: { items: string[]; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={ordered ? "list-decimal space-y-1.5 pl-6" : "list-disc space-y-1.5 pl-6"}>
      {items.map((x, i) => <li key={i}><RichText text={x} inline /></li>)}
    </Tag>
  );
}

const Terms = ({ items }: { items: { id: string; term: string; meaning: string }[] }) => (
  <dl className="space-y-3">
    {items.map((d) => (
      <div key={d.id}>
        <dt className="font-semibold">{d.term}</dt>
        <dd><RichText text={d.meaning} /></dd>
      </div>
    ))}
  </dl>
);

function Notes({ t }: { t: Topic }) {
  const lists: [string, string[]][] = [
    ["Characteristics", t.characteristics.map((x) => x.point)],
    ["Why it matters", t.importance_points.map((x) => x.point)],
    ["Advantages", t.advantages.map((x) => x.point)],
    ["Disadvantages", t.disadvantages.map((x) => x.point)],
  ];
  return (
    <article className="max-w-3xl space-y-9 text-[1.05rem] leading-relaxed">
      <RichText text={t.lesson_content?.introduction} />
      {t.learning_objectives.length > 0 && <Block title="By the end, you should be able to"><List items={t.learning_objectives.map((o) => o.objective)} /></Block>}
      {t.definitions.length > 0 && <Block title="Definitions"><Terms items={t.definitions} /></Block>}
      {t.main_content_sections.map((s) => {
        const points = parseJson<string[]>(s.key_points_json, []);
        const examples = parseJson<string[]>(s.examples_json, []);
        return (
          <Block key={s.id} title={s.heading}>
            <RichText text={s.explanation} />
            {points.length > 0 && <List items={points} />}
            {examples.length > 0 && (
              <div className="space-y-2 rounded-2xl bg-muted p-4">
                <h3 className="font-semibold">Examples</h3>
                <List items={examples} />
              </div>
            )}
          </Block>
        );
      })}
      {lists.map(([title, items]) => items.length > 0 && <Block key={title} title={title}><List items={items} /></Block>)}
      {t.processes.length > 0 && (
        <Block title="Step by step">
          <ol className="list-decimal space-y-2 pl-6">
            {t.processes.map((p) => (
              <li key={p.id}>
                <span className="font-semibold">{p.title}</span>
                <RichText text={p.description} />
              </li>
            ))}
          </ol>
        </Block>
      )}
      {t.activities.map((a) => {
        const materials = parseJson<string[]>(a.materials_json, []);
        const steps = parseJson<string[]>(a.procedure_json, []);
        return (
          <Block key={a.id} title={`Activity: ${a.title}`}>
            <RichText text={a.objective} />
            {materials.length > 0 && <><h3 className="font-semibold">You need</h3><List items={materials} /></>}
            {steps.length > 0 && <><h3 className="font-semibold">What to do</h3><List items={steps} ordered /></>}
            {a.expected_observation && <><h3 className="font-semibold">What you should see</h3><RichText text={a.expected_observation} /></>}
          </Block>
        );
      })}
      {t.applications.length > 0 && <Block title="In real life"><List items={t.applications.map((a) => a.application)} /></Block>}
      {t.lesson_content?.summary && (
        <div className="rounded-2xl border-l-4 border-primary bg-card p-5"><Block title="Summary"><RichText text={t.lesson_content.summary} /></Block></div>
      )}
    </article>
  );
}

function Words({ words }: { words: Topic["keywords"] }) {
  if (!words.length) return <Empty icon={KeyRound} title="No key words for this topic" />;
  return <div className="max-w-3xl"><Terms items={words.map((w) => ({ id: w.id, term: w.word, meaning: w.meaning }))} /></div>;
}

function Questions({ topicId }: { topicId: string }) {
  const questions = useApi<RevisionQuestion[]>(`/curriculum/revision-questions/${topicId}`);
  return (
    <Async of={questions}>
      {(all) =>
        all.length ? (
          <ol className="max-w-3xl space-y-4">
            {all.map((q, i) => {
              const raw = parseJson<Record<string, string> | { letter: string; text: string }[]>(q.options_json, {});
              const listed = Array.isArray(raw) ? raw.map((o): [string, string] => [o.letter, o.text]) : Object.entries(raw);
              const options: [string, string][] = q.question_type === "true_false" ? [["True", "True"], ["False", "False"]] : listed;
              const match = options.find(([letter]) => letter.toLowerCase() === q.correct_answer?.trim().toLowerCase());
              return match ? (
                <QuickQuestion key={q.id} n={i + 1} question={q.question} options={options} correct={match[0]} explanation={q.explanation} />
              ) : (
                <RevealQuestion key={q.id} n={i + 1} question={q.question} answer={[q.correct_answer, q.answer_text, q.explanation].filter(Boolean).join("\n\n") || "No answer has been added for this one."} />
              );
            })}
          </ol>
        ) : (
          <Empty icon={HelpCircle} title="No revision questions yet" />
        )
      }
    </Async>
  );
}
