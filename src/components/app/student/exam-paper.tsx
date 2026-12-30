"use client";

import { memo } from "react";
import { Bubble } from "@/components/app/bubble";
import { Picture } from "@/components/app/picture";
import { RichText } from "@/components/app/rich-text";
import { parseJson, plural } from "@/lib/app/format";
import { type Question, isDrawn, isOptional } from "@/lib/app/student";
import { cn } from "@/lib/utils";
import { DrawPad } from "./draw-pad";

/** Objective questions are answered by shading, never by clicking the option itself. */
export const isShaded = (q: Question) => q.type === "MCQ" || q.type === "TRUE_FALSE";

const TRUE_FALSE = [
  { letter: "True", text: "True" },
  { letter: "False", text: "False" },
];
const optionsOf = (q: Question) => (q.type === "MCQ" && q.options.length ? q.options : TRUE_FALSE);

export const questionId = (id: string) => `question-${id}`;
export const optionId = (id: string, letter: string) => `option-${id}-${letter}`;

/** One row of the shading sheet. Shading the same space again rubs it out. */
export function BubbleRow({ q, number, value, onShade }: { q: Question; number: number; value: string; onShade: (letter: string) => void }) {
  return (
    <div role="group" aria-label={`Question ${number}`} className="flex flex-wrap gap-1.5">
      {optionsOf(q).map((o) => (
        <button
          key={o.letter}
          type="button"
          aria-pressed={value === o.letter}
          aria-label={`Question ${number}, option ${o.letter}`}
          onClick={() => onShade(o.letter)}
          className="flex h-9 w-11 items-center justify-center rounded-full hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Bubble shaded={value === o.letter} className="h-6 w-10 text-xs">{o.letter[0]}</Bubble>
        </button>
      ))}
    </div>
  );
}

/** The right-hand sheet: one numbered row for every question on the paper. */
export function ShadingSheet({
  questions,
  answers,
  isAnswered,
  onShade,
  onJump,
}: {
  questions: Question[];
  answers: Record<string, string>;
  isAnswered: (q: Question) => boolean;
  onShade: (q: Question, letter: string) => void;
  onJump: (q: Question) => void;
}) {
  return (
    <ol className="divide-y divide-dashed">
      {questions.map((q, i) => (
        <li key={q.id} className={cn("flex items-center gap-2 py-1", i % 5 === 4 && "divide-solid border-b-2 border-b-foreground/20")}>
          <button
            type="button"
            onClick={() => onJump(q)}
            aria-label={`Go to question ${i + 1}`}
            className="w-8 shrink-0 rounded-md py-1 text-right font-display text-sm font-semibold tabular-nums hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {i + 1}
          </button>
          {isShaded(q) ? (
            <BubbleRow q={q} number={i + 1} value={answers[q.id] ?? ""} onShade={(letter) => onShade(q, letter)} />
          ) : (
            <button
              type="button"
              onClick={() => onJump(q)}
              className="flex h-9 flex-1 items-center gap-2 rounded-lg px-1.5 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Bubble shaded={isAnswered(q)} className="h-6 w-10" />
              {isAnswered(q) ? "Answered" : isDrawn(q.type) ? "Draw your answer" : "Write your answer"}
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

// Memoised: the clock ticks every second and these hold the slow-to-render text.
const QuestionText = memo(function QuestionText({ q, previous }: { q: Question; previous?: Question }) {
  // A heading or passage shared by several questions is printed once, above the first of them.
  const newSection = q.section !== previous?.section || q.instruction !== previous?.instruction;
  const newPassage = q.passage && q.passage.content !== previous?.passage?.content;
  return (
    <div className="space-y-4">
      {newSection && (q.section || q.instruction) && (
        <div className="space-y-1 border-l-4 border-primary pl-4 text-sm">
          {q.section && <p className="font-semibold">{q.section}</p>}
          <RichText text={q.instruction} className="text-muted-foreground" />
        </div>
      )}
      {newPassage && (
        <details open className="rounded-2xl border bg-background p-5">
          <summary className="cursor-pointer font-display font-semibold">{q.passage!.title || "Passage"}</summary>
          <RichText text={q.passage!.content} className="mt-3 leading-relaxed" />
          {q.passage!.imageUrl && <Picture src={q.passage!.imageUrl} alt="Picture for the passage" className="mt-3 rounded-xl bg-white" />}
        </details>
      )}
      <RichText text={q.context} className="text-muted-foreground" />
      <RichText text={q.prompt} className="text-lg leading-relaxed" />
      {q.imageUrl && <Picture src={q.imageUrl} alt="Diagram for this question" className="max-h-[28rem] rounded-xl border bg-white" />}
    </div>
  );
});

const OptionText = memo(function OptionText({ text }: { text: string }) {
  return <RichText text={text} inline className="min-w-0 flex-1" />;
});

/** One question as printed in the booklet, with its writing space when it isn't objective. */
export function PaperQuestion({
  q,
  previous,
  number,
  value,
  drawing,
  onAnswer,
  onDraw,
  onShade,
}: {
  q: Question;
  previous?: Question;
  number: number;
  value: string;
  drawing?: string;
  onAnswer: (v: string) => void;
  onDraw: (png: string | null) => void;
  onShade: (letter: string) => void;
}) {
  return (
    <li id={questionId(q.id)} className="scroll-mt-20 space-y-4 px-4 py-6 sm:px-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display font-bold tabular-nums">Question {number}</h2>
        <p className="text-sm text-muted-foreground">{plural(q.marks, "mark")}{isOptional(q) && ", optional"}</p>
      </div>
      <QuestionText q={q} previous={previous} />
      {isShaded(q) ? (
        <>
          <ul className="space-y-1.5">
            {optionsOf(q).map((o) => {
              const chosen = value === o.letter;
              return (
                <li
                  key={o.letter}
                  id={optionId(q.id, o.letter)}
                  className={cn("flex scroll-my-24 items-start gap-3 rounded-xl border border-transparent px-3 py-2 transition-colors", chosen && "border-primary bg-primary/20")}
                >
                  <span className="font-display font-bold">{o.letter[0]}.</span>
                  <OptionText text={o.text} />
                  {chosen && <span className="sr-only">(your shaded answer)</span>}
                </li>
              );
            })}
          </ul>
          {/* Narrow screens have no room for the sheet beside the paper. */}
          <div className="flex flex-wrap items-center gap-3 border-t border-dashed pt-3 lg:hidden">
            <span className="text-sm text-muted-foreground">Shade your answer</span>
            <BubbleRow q={q} number={number} value={value} onShade={onShade} />
          </div>
        </>
      ) : (
        <WritingSpace q={q} value={value} drawing={drawing} onAnswer={onAnswer} onDraw={onDraw} />
      )}
    </li>
  );
}

const fieldClass =
  "w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** Ruled lines, like a page of the answer booklet. The lines scroll with the writing. */
const ruled: React.CSSProperties = {
  lineHeight: "2rem",
  paddingTop: 0,
  paddingBottom: 0,
  backgroundImage: "repeating-linear-gradient(transparent 0 calc(2rem - 1px), var(--border) calc(2rem - 1px) 2rem)",
  backgroundAttachment: "local",
};

function WritingSpace({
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
      <textarea
        aria-label="Your answer"
        rows={q.type === "ESSAY" ? 16 : 6}
        className={cn(fieldClass, "resize-y")}
        style={ruled}
        value={value}
        onChange={(e) => onAnswer(e.target.value)}
      />
      <p className="text-right text-sm text-muted-foreground tabular-nums">{plural(words, "word")}</p>
    </div>
  );
}
