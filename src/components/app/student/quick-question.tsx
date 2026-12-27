"use client";

import { useState, type ReactNode } from "react";
import { Bubble } from "@/components/app/bubble";
import { cardClass } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { cn } from "@/lib/utils";

/** One practice question, marked the moment an answer is chosen. */
export function QuickQuestion({
  n,
  question,
  options,
  correct,
  explanation,
  picture,
  solution,
  onAnswer,
}: {
  n: number;
  question: string;
  options: [string, string][];
  correct: string;
  explanation?: string | null;
  picture?: ReactNode;
  /** The full working, shown under the explanation. */
  solution?: ReactNode;
  onAnswer?: (isCorrect: boolean) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <li className={cn(cardClass, "space-y-4")}>
      <div className="flex gap-3">
        <span className="font-display font-semibold tabular-nums">{n}.</span>
        <RichText text={question} className="min-w-0 flex-1" />
      </div>
      {picture}
      <div className="space-y-2">
        {options.map(([letter, text]) => {
          const right = chosen !== null && letter === correct;
          const wrong = chosen === letter && letter !== correct;
          return (
            <button
              key={letter}
              type="button"
              disabled={chosen !== null}
              onClick={() => {
                setChosen(letter);
                onAnswer?.(letter === correct);
              }}
              className={cn(
                "flex min-h-12 w-full items-center gap-3 rounded-xl border bg-background px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring",
                chosen === null && "hover:border-foreground/40",
                right && "border-success/50 bg-success/10",
                wrong && "border-destructive/50 bg-destructive/10",
              )}
            >
              <Bubble shaded={chosen === letter}>{letter[0]}</Bubble>
              <RichText text={text} inline className="min-w-0 flex-1" />
              {right && <span className="shrink-0 text-sm font-medium">Correct answer</span>}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {chosen !== null && (
          <div className="border-l-4 border-primary pl-4">
            <p className="font-semibold">{chosen === correct ? "Correct" : "Not quite"}</p>
            <RichText text={explanation} />
            {solution && <div className="mt-4 space-y-3"><p className="font-semibold">Solution</p>{solution}</div>}
          </div>
        )}
      </div>
    </li>
  );
}

/** A question to think through, then check. */
export function RevealQuestion({ n, question, answer, picture, solution }: { n: number; question: string; answer: string; picture?: ReactNode; solution?: ReactNode }) {
  return (
    <li className={cn(cardClass, "space-y-3")}>
      <div className="flex gap-3">
        <span className="font-display font-semibold tabular-nums">{n}.</span>
        <RichText text={question} className="min-w-0 flex-1" />
      </div>
      {picture}
      <details>
        <summary className="w-fit cursor-pointer rounded-sm font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-ring">{solution ? "Show solution" : "Show answer"}</summary>
        <div className="mt-3 space-y-4 border-l-4 border-primary pl-4">
          {solution}
          {solution ? <p><span className="font-semibold">Answer: </span><RichText text={answer} inline /></p> : <RichText text={answer} />}
        </div>
      </details>
    </li>
  );
}
