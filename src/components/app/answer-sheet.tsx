import Link from "next/link";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

const OPTIONS = ["A", "B", "C", "D"];
// One shaded answer per question, as on a finished BECE objective sheet.
const ANSWERS = "BDACABDCCADBBCADACDBDBCA";

/** Decorative panel beside the login forms: a shaded objective answer sheet. */
export function AnswerSheet() {
  return (
    <aside className="sticky top-0 hidden h-dvh overflow-hidden bg-panel text-white lg:flex lg:flex-col lg:justify-between lg:p-10">
      <Link href="/" aria-label="StudyPal website" className="relative z-10 w-fit rounded-xl">
        <Logo />
      </Link>

      <div aria-hidden className="absolute inset-y-0 right-0 left-10 flex items-center">
        <div className="grid -rotate-6 grid-flow-col grid-rows-12 gap-x-14 gap-y-5">
          {Array.from(ANSWERS, (answer, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-6 text-right font-display text-sm text-slate-400 tabular-nums">{i + 1}</span>
              {OPTIONS.map((o) => (
                <span
                  key={o}
                  className={cn(
                    "flex h-6 w-10 items-center justify-center rounded-full border text-xs font-bold",
                    o === answer ? "border-primary bg-primary text-primary-foreground" : "border-slate-600 text-slate-500",
                  )}
                >
                  {o}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-panel via-panel/95 to-transparent" />

      <div className="relative max-w-md space-y-3">
        <p className="font-display text-4xl leading-tight font-bold tracking-tight text-balance">
          Walk into the exam hall knowing the answers.
        </p>
        <p className="text-slate-300">BECE and WASSCE practice for students, with parents and teachers in the picture.</p>
      </div>
    </aside>
  );
}
