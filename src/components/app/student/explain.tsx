"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { linkClass } from "@/components/app/auth-heading";
import { Notice, SubmitButton } from "@/components/app/form";
import { RichText } from "@/components/app/rich-text";
import { ApiError, api, errorMessage } from "@/lib/app/client";

type Reply = { data: { explanation: string; messages: unknown[] } };

/** AI help with one question. Costs credits the first time each question is opened. */
export function Explain({ questionId }: { questionId: string }) {
  const [replies, setReplies] = useState<string[]>([]);
  const [messages, setMessages] = useState<unknown[]>([]);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<{ text: string; credits: boolean } | null>(null);

  const ask = async (deeper: boolean) => {
    setPending(true);
    setProblem(null);
    try {
      const { data } = deeper
        ? await api<Reply>("/ai/think-carefully", { method: "POST", body: { messages, questionId } })
        : await api<Reply>(`/ai/insight/${questionId}`);
      setReplies((r) => [...r, data.explanation]);
      setMessages(data.messages);
    } catch (e) {
      const credits = e instanceof ApiError && e.status === 402;
      setProblem({
        credits,
        // Anything else is the AI service failing, and its raw error means nothing to a student.
        text: credits ? errorMessage(e) : e instanceof ApiError && e.status >= 500 ? "The AI tutor couldn't answer just now. Try again in a moment." : errorMessage(e),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div aria-live="polite" className="space-y-4">
        {replies.map((r, i) => (
          <div key={i} className="rounded-xl bg-muted p-4">
            <p className="mb-2 text-sm font-semibold">{i ? "More detail from the AI tutor" : "From the AI tutor"}</p>
            <RichText text={r} />
          </div>
        ))}
      </div>
      {problem && (
        <Notice>
          {problem.text}{" "}
          {problem.credits && <Link href="/student/credits" className={linkClass}>Get credits</Link>}
        </Notice>
      )}
      <SubmitButton type="button" variant="outline" pending={pending} onClick={() => void ask(replies.length > 0)} className="h-10 w-auto px-4 text-sm hover:bg-muted">
        {!pending && <Sparkles aria-hidden />}
        {pending ? "The AI tutor is thinking" : replies.length ? "Go deeper (5 credits)" : "Explain with AI (10 credits)"}
      </SubmitButton>
    </div>
  );
}
