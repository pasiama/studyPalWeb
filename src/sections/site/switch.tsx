"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

const TOOLS = [
  {
    name: "Past-question booklets",
    good: "Real questions, a fair price, and they never need charging.",
    gap: "The back page says the answer is C. It can't tell you why you were so sure it was B.",
    us: "Ask about any question and get the reasoning, step by step. Your results then sort themselves by topic, so you know which chapter keeps catching you out.",
  },
  {
    name: "Video lessons",
    good: "Brilliant teachers, on any topic, whenever you like.",
    gap: "Nodding along feels like learning. Nobody stops the video to check, and the next one is football.",
    us: "Our lessons ask you back. You read a little, follow a worked example, then answer questions on it before you move on.",
  },
  {
    name: "AI chatbots",
    good: "Quick, patient, and willing to talk about anything.",
    gap: "It has never seen your syllabus or your last mock. Ask nicely and it will write the essay you were supposed to learn to write.",
    us: "Our AI starts from the question you missed. It marks the essay you wrote, for content, organisation and expression, and tells you what to improve.",
  },
  {
    name: "Study group chats",
    good: "Your friends are there, and somebody always has the paper.",
    gap: "Answers arrive without the working. Some are wrong. By nine o'clock everyone is discussing something else.",
    us: "Discussions live inside your classroom, beside the quiz they're about, with your teacher in the room.",
  },
  {
    name: "Global learning apps",
    good: "Polished, playful and made by very large teams.",
    gap: "Their Grade 8 isn't your Basic 8. Nobody there will set you a question on SSNIT or the District Assembly.",
    us: "Every lesson carries the code of the Ghanaian syllabus point it teaches. The examples come from the market, the lagoon and the farm.",
  },
];

export function Switch() {
  const [at, setAt] = useState(0);
  const tool = TOOLS[at];
  return (
    <section id="why" className="band scroll-mt-10">
      <div className="wrap">
        <h2 className="title rise max-w-4xl">What do you study with now? Here&apos;s our honest case for switching.</h2>
        <div className="mt-14 grid gap-8 lg:grid-cols-[20rem_1fr] lg:gap-14">
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" role="group" aria-label="What you use now">
            {TOOLS.map((t, i) => (
              <button
                key={t.name}
                type="button"
                aria-pressed={i === at}
                onClick={() => setAt(i)}
                className="focus relative min-h-13 shrink-0 rounded-full px-5 text-left font-display font-semibold whitespace-nowrap lg:text-lg"
              >
                {i === at && <motion.span layoutId="tool" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", bounce: 0.18, duration: 0.55 }} />}
                <span className={i === at ? "relative text-primary-foreground" : "relative text-muted-foreground"}>{t.name}</span>
              </button>
            ))}
          </div>

          <div aria-live="polite" className="min-h-[34rem] sm:min-h-[27rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={at} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
                <div className="grid gap-8 sm:grid-cols-2">
                  <div>
                    <h3 className="font-semibold">What they do well</h3>
                    <p className="lead mt-2 text-muted-foreground">{tool.good}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Where they leave you</h3>
                    <p className="lead mt-2 text-muted-foreground">{tool.gap}</p>
                  </div>
                </div>
                <div className="mt-9 rounded-3xl bg-[#0b1120] p-7 text-white sm:p-10 dark:bg-card">
                  <h3 className="font-semibold text-[#facc15]">What StudyPal does</h3>
                  <p className="mt-3 font-display text-xl leading-snug font-medium text-pretty sm:text-3xl">{tool.us}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
