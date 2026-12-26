"use client";

import { useState } from "react";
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
  onAnswer,
}: {
  n: number;
  question: string;
  options: [string, string][];
  correct: string;
  explanation?: string | null;
  onAnswer?: (isCorrect: boolean) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <li className={cn(cardClass, "space-y-4")}>
      <div className="flex gap-3">
        <span className="font-display font-semibold tabular-nums">{n}.</span>
        <RichText text={question} className="min-w-0 flex-1" />
      </div>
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
          </div>
        )}
      </div>
    </li>
  );
}

/** A question to think through, then check. */
export function RevealQuestion({ n, question, answer }: { n: number; question: string; answer: string }) {
  return (
    <li className={cn(cardClass, "space-y-3")}>
      <div className="flex gap-3">
        <span className="font-display font-semibold tabular-nums">{n}.</span>
        <RichText text={question} className="min-w-0 flex-1" />
      </div>
      <details>
        <summary className="w-fit cursor-pointer rounded-sm font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-ring">Show answer</summary>
        <RichText text={answer} className="mt-3 border-l-4 border-primary pl-4" />
      </details>
    </li>
  );
}
