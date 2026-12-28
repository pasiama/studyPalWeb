"use client";

import { motion, useReducedMotion } from "framer-motion";

const SCORES = [["Content", 16, 20], ["Organisation", 4, 5], ["Expression", 4, 5]] as const;

/** Text the red pen underlines when it scrolls into view. */
function Under({ children, note, delay }: { children: React.ReactNode; note: string; delay: number }) {
  const still = useReducedMotion();
  return (
    <>
      <span className="relative">
        <motion.span
          aria-hidden
          className="absolute inset-x-0 -bottom-0.5 h-[3px] origin-left rounded-full bg-[#dc2626]"
          initial={still ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 1 }}
          transition={{ delay, duration: 0.5 }}
        />
        {children}
      </span>{" "}
      <span className="pen text-[1.65rem] text-[#b91c1c]">{note}</span>
    </>
  );
}

export function Marking() {
  const still = useReducedMotion();
  return (
    <section className="band overflow-hidden">
      <div className="wrap grid items-center gap-16 lg:grid-cols-2">
        <div className="relative mx-auto w-full max-w-xl lg:order-2">
          <div className="rise">
            <div className="-rotate-2 rounded-lg bg-[#fffef9] p-7 text-[#0b1120] shadow-[0_35px_70px_-35px_rgb(2_6_23/0.55)] sm:p-11 dark:bg-[#f5f3ea]">
              <p className="border-b-2 border-[#93c5fd] pb-3 font-display font-semibold">Write a letter to your District Chief Executive about waste in your town.</p>
              <div className="mt-5 space-y-4 text-[1.05rem] leading-8">
                <p>
                  <Under note="clear opening!" delay={0.2}>I am writing about the gutter behind Mankessim market.</Under>{" "}
                  Every time it rains, the water carries plastic into the classrooms of our school.
                </p>
                <p>
                  Last month <Under note="were" delay={0.8}>two of my classmates was</Under> sick for a week.{" "}
                  <Under note="say how many, and where" delay={1.4}>We need some bins.</Under>
                </p>
              </div>
              <div className="mt-8 space-y-3 border-t border-slate-300 pt-6">
                {SCORES.map(([name, got, of], i) => (
                  <div key={name} className="grid grid-cols-[7rem_1fr_3.5rem] items-center gap-3">
                    <span>{name}</span>
                    <span className="h-3 overflow-hidden rounded-full bg-slate-200">
                      <motion.span
                        className="block h-full origin-left rounded-full bg-[#facc15]"
                        style={{ width: `${(got / of) * 100}%` }}
                        initial={still ? false : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 + i * 0.2, duration: 0.8, ease: "easeOut" }}
                      />
                    </span>
                    <span className="text-right font-semibold tabular-nums">{got}/{of}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">An example, to show how marking works.</p>
        </div>

        <div>
          <h2 className="title rise">Write it tonight. Read your marks tonight.</h2>
          <p className="lead mt-6 max-w-lg text-muted-foreground">
            A composition teaches you most while you still remember writing it. StudyPal marks yours for content, organisation
            and expression, the way an examiner would look at it, and tells you what would have earned more.
          </p>
          <p className="lead mt-4 max-w-lg text-muted-foreground">
            It won&apos;t write the essay for you. In the exam hall, there&apos;s only you and the pen.
          </p>
        </div>
      </div>
    </section>
  );
}
