"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";
import { useState } from "react";
import { Cta } from "./ui";

// Taken word for word from published StudyPal lessons.
const QUESTIONS = [
  { from: "Science, Basic 9", lesson: "How binary compounds form", q: "Which is a molecule but not a compound?", options: ["H₂O", "NaCl", "O₂", "MgO"], answer: 2, why: "It has two atoms joined, but only one element." },
  { from: "Mathematics, Basic 7", lesson: "How big is a billion?", q: "How many GH₵100 notes make GH₵4,500,000?", options: ["45,000", "4,500", "450,000", "450"], answer: 0, why: "Divide the amount by the value of one note. Cross out two zeros in both numbers: 45,000 ÷ 1 = 45,000." },
  { from: "English Language, Basic 9", lesson: "Our country, our world: talking about big issues", q: "“Ten new bins for a city of a million people are ___.”", options: ["something turned a blind eye to", "a drop in the ocean", "nipped in the bud", "a round table"], answer: 1, why: "Far too little for so large a need." },
];
const VERDICT = [
  "None yet, and that's useful: you now know three lessons to start with.",
  "One down. The other two each have a lesson waiting for you.",
  "Two out of three. One short lesson closes the gap.",
  "Full marks. Shall we try something harder?",
];

export function TryIt() {
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const q = QUESTIONS[at];
  const pick = picks[at];
  const marked = pick !== undefined;
  const score = picks.filter((p, i) => p === QUESTIONS[i].answer).length;

  return (
    <section id="try" className="band scroll-mt-10 bg-secondary">
      <div className="wrap grid items-start gap-12 lg:grid-cols-[1fr_1.25fr]">
        <div className="lg:sticky lg:top-32">
          <h2 className="title rise">Don&apos;t take our word for it. Take the test.</h2>
          <p className="lead mt-6 max-w-md text-muted-foreground">
            Three real questions from three real lessons. Shade an answer and see what happens when a question answers back.
          </p>
        </div>

        <div className="rounded-3xl bg-background p-6 shadow-[0_30px_60px_-35px_rgb(2_6_23/0.45)] sm:p-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={at} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }}>
              {q ? (
                <>
                  <p className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
                    <span>{q.from}</span>
                    <span>Question {at + 1} of {QUESTIONS.length}</span>
                  </p>
                  <h3 className="mt-4 font-display text-2xl leading-tight font-semibold sm:text-3xl">{q.q}</h3>
                  <div className="mt-7 space-y-2" role="group" aria-label="Answers">
                    {q.options.map((o, i) => {
                      const right = marked && i === q.answer;
                      const wrong = marked && i === pick && !right;
                      return (
                        <button
                          key={o}
                          type="button"
                          disabled={marked}
                          data-on={right || wrong}
                          onClick={() => setPicks([...picks, i])}
                          style={{ "--shade": right ? "#4ade80" : wrong ? "#fca5a5" : "#facc15" } as React.CSSProperties}
                          className="opt flex min-h-14 w-full items-center gap-4 rounded-2xl px-3 text-left text-lg transition-colors enabled:hover:bg-secondary"
                        >
                          <i><b>{"ABCD"[i]}</b></i>
                          <span className="flex-1">{o}</span>
                          {right && <><Check className="size-5 text-success" aria-hidden /><span className="sr-only">Correct answer</span></>}
                          {wrong && <><X className="size-5 text-destructive" aria-hidden /><span className="sr-only">Your answer</span></>}
                        </button>
                      );
                    })}
                  </div>
                  <div aria-live="polite">
                    {marked && (
                      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 border-t pt-6">
                        <p className="font-display text-lg font-semibold">{pick === q.answer ? "Correct." : `Not quite. It's ${"ABCD"[q.answer]}.`}</p>
                        <p className="mt-1.5 text-lg leading-relaxed">{q.why}</p>
                        <p className="mt-3 text-muted-foreground">Covered in the lesson “{q.lesson}”.</p>
                        <button type="button" onClick={() => setAt(at + 1)} className="btn btn-sun mt-6">
                          {at + 1 < QUESTIONS.length ? "Next question" : "See your score"}
                          <ArrowRight className="size-4.5" aria-hidden />
                        </button>
                      </motion.div>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-6">
                  <p className="font-display text-8xl font-bold tracking-tighter">{score}/{QUESTIONS.length}</p>
                  <p className="lead mt-5 max-w-md">{VERDICT[score]}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Cta href="/register" className="btn-sun">Keep going on StudyPal</Cta>
                    <button type="button" className="btn btn-line" onClick={() => { setAt(0); setPicks([]); }}>Try again</button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
