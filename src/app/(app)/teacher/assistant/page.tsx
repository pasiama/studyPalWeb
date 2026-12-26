"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Async, PageHeader, Section, cardClass } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/app/client";
import { ago, parseJson } from "@/lib/app/format";
import { LEVELS, SUBJECTS } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Kind = "LESSON_NOTE" | "QUIZ";
const KINDS = { "Lesson note": "LESSON_NOTE", "Quiz with answers": "QUIZ" } as const;
type Session = { id: string; type: string; subject: string; topic: string; level: string; content: string; createdAt: string };
type Open = { title: string; content: unknown };
const kindName = (type: string) => (type === "QUIZ" ? "Quiz" : "Lesson note");

export default function AssistantPage() {
  const history = useApi<Session[]>("/ecosystem/ai/history");
  const balance = useApi<{ balance: number; costs: Record<string, number> }>("/credits/balance");
  const [kind, setKind] = useState<keyof typeof KINDS>("Lesson note");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("JHS");
  const [topic, setTopic] = useState("");
  const [extra, setExtra] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const cost = balance.data?.costs[KINDS[kind] === "QUIZ" ? "lesson_content_quiz" : "lesson_content_note"];

  const write = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const type: Kind = KINDS[kind];
      const { data } = await api<{ data: unknown }>("/ecosystem/ai/generate", { method: "POST", body: { type, subject, topic: topic.trim(), level, additionalPrompt: extra.trim() || undefined } });
      setOpen({ title: `${topic.trim()}, ${subject}, ${level}`, content: data });
      history.reload();
      balance.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError("Something went wrong. Try again.", 0));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="space-y-6">
        <PageHeader title="AI assistant">Drafts lesson notes and quizzes for you to check and print or copy.</PageHeader>
        <form className="space-y-5" onSubmit={(e) => void write(e)}>
          <Choices label="What do you need?" options={Object.keys(KINDS) as (keyof typeof KINDS)[]} value={kind} onToggle={setKind} />
          <SelectField label="Subject" required placeholder="Choose a subject" options={SUBJECTS} value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Choices label="Level" options={LEVELS} value={level} onToggle={setLevel} />
          <TextField label="Topic" required value={topic} onChange={(e) => setTopic(e.target.value)} />
          <TextArea label="Anything to include? (optional)" rows={2} value={extra} onChange={(e) => setExtra(e.target.value)} />
          {error && (
            <Notice>
              {error.message} {error.status === 402 && <Link href="/teacher/credits" className="font-semibold underline">Get more credits</Link>}
              {error.status >= 500 && "You haven't been charged."}
            </Notice>
          )}
          <SubmitButton pending={pending} disabled={!subject || !topic.trim()}>{pending ? "Writing" : KINDS[kind] === "QUIZ" ? "Write the quiz" : "Write the note"}</SubmitButton>
          {cost !== undefined && (
            <p className="text-sm text-muted-foreground">
              Costs {cost} credits. You have {balance.data!.balance}. To set a quiz for students to take online, <Link href="/teacher/quizzes/new" className="font-medium text-foreground underline underline-offset-4">create a quiz</Link> instead.
            </p>
          )}
        </form>
        <Section title="Written before">
          <Async of={history} rows={2}>
            {(all) =>
              all.length ? (
                <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                  {all.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setOpen({ title: `${s.topic}, ${s.subject}, ${s.level}`, content: parseJson<unknown>(s.content, s.content) })}
                        className="block w-full p-4 text-left hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className="block font-medium">{s.topic}</span>
                        <span className="block text-sm text-muted-foreground">{kindName(s.type)}, {s.subject}, {ago(s.createdAt).toLowerCase()}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">Your last 10 are kept here, free to open again.</p>
              )
            }
          </Async>
        </Section>
      </div>
      <div aria-live="polite" className={cn("min-w-0 max-xl:-order-1", !open && "max-xl:hidden")}>
        {open ? (
          <article className={cn(cardClass, "space-y-6 sm:p-8")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold">{open.title}</h2>
              <Copy content={open.content} />
            </div>
            <Written value={open.content} depth={0} />
            <p className="border-t pt-4 text-sm text-muted-foreground">Written by AI. Check the facts before you teach from it.</p>
          </article>
        ) : (
          <div className="hidden h-full min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-8 text-center text-muted-foreground xl:flex">
            <Sparkles className="size-8 text-brand-ink" aria-hidden />
            <p>What you ask for shows up here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const words = (key: string) => {
  const spaced = key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return /^[A-D]$/.test(spaced) ? spaced : spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
};
const isPlain = (v: unknown): v is string | number | boolean => ["string", "number", "boolean"].includes(typeof v);

/** The AI chooses its own field names, so this lays out whatever comes back: names as headings, lists as lists. */
function Written({ value, depth }: { value: unknown; depth: number }) {
  if (value == null || value === "") return null;
  if (isPlain(value)) return <RichText text={String(value)} />;
  if (Array.isArray(value)) {
    const plain = value.every(isPlain);
    return (
      <ol className={plain ? "list-disc space-y-1 pl-5" : "space-y-5"}>
        {value.map((v, i) => (
          <li key={i} className={plain ? undefined : "space-y-3 border-l-4 border-primary pl-4"}>
            {plain ? <RichText text={String(v)} inline /> : <Written value={v} depth={depth + 1} />}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className={depth ? "space-y-2" : "space-y-6"}>
      {Object.entries(value as object).map(([key, v]) =>
        depth && isPlain(v) ? (
          <p key={key}><span className="font-semibold">{words(key)}:</span> <RichText text={String(v)} inline /></p>
        ) : (
          <section key={key} className="space-y-2">
            {depth ? <p className="font-semibold">{words(key)}</p> : <h3 className="font-display text-lg font-semibold">{words(key)}</h3>}
            <Written value={v} depth={depth + 1} />
          </section>
        ),
      )}
    </div>
  );
}

function asText(value: unknown, indent = ""): string {
  if (value == null) return "";
  if (isPlain(value)) return `${indent}${value}`;
  if (Array.isArray(value)) return value.map((v, i) => (isPlain(v) ? `${indent}- ${v}` : `${indent}${i + 1}.\n${asText(v, `${indent}  `)}`)).join("\n");
  return Object.entries(value).map(([k, v]) => (isPlain(v) ? `${indent}${words(k)}: ${v}` : `${indent}${words(k)}\n${asText(v, `${indent}  `)}`)).join(indent ? "\n" : "\n\n");
}

function Copy({ content }: { content: unknown }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      className="h-10 rounded-xl px-4"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(asText(content));
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          // Clipboard blocked: the text can still be selected and copied.
        }
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy text"}</span>
    </Button>
  );
}
