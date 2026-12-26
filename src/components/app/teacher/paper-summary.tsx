"use client";

import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Notice } from "@/components/app/form";
import { Meter, cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Summary = { aiInsight: string | null; weakTopics: { topic: string; rate: number; correct: number; wrong: number }[] };

/** Topics on one paper and a short AI summary. Each one is written by AI, so it waits to be asked. */
export function PaperSummary({ quizId, studentId, paperId }: { quizId: string; studentId: string; paperId: string }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const { pending, error, send } = useSend();
  if (!summary)
    return (
      <div className="space-y-3">
        {error && <Notice>{error}</Notice>}
        <Button
          variant="outline"
          className="h-11 rounded-xl px-5"
          disabled={pending}
          onClick={() =>
            void send(async () => {
              const { data } = await api<{ data: Summary }>(`/quizzes/${quizId}/student/${studentId}?submissionId=${paperId}`);
              setSummary(data);
            }, () => {})()
          }
        >
          {pending && <LoaderCircle className="animate-spin" aria-hidden />}
          {pending ? "Reading the paper" : "Summarise this paper with AI"}
        </Button>
      </div>
    );
  return (
    <section className={cn(cardClass, "space-y-5")}>
      <h2 className="font-display text-xl font-semibold">Summary</h2>
      {summary.aiInsight ? (
        <div className="space-y-1">
          <p className="whitespace-pre-line">{summary.aiInsight}</p>
          <p className="text-sm text-muted-foreground">Written by AI. Check it against the answers below.</p>
        </div>
      ) : (
        <p>The AI couldn&apos;t write a summary this time. Here is how each topic went.</p>
      )}
      {summary.weakTopics.length > 0 && (
        <ul className="space-y-4">
          {summary.weakTopics.map((t) => (
            <li key={t.topic} className="space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 font-medium">{t.topic}</span>
                <span className="shrink-0 text-sm tabular-nums">{t.correct} of {t.correct + t.wrong} correct</span>
              </div>
              <Meter value={t.rate} label={`${t.topic}, answers correct`} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
