import { cn } from "@/lib/utils";
import { Cta } from "./ui";

const panel = "rounded-2xl p-6 sm:p-8";

function WeakTopics() {
  const rows = [["Fractions", 91], ["Angles", 78], ["Probability", 64], ["Algebra", 42]] as const;
  return (
    <div className={cn(panel, "bg-white")}>
      <p className="font-display text-lg font-semibold">Mathematics by topic</p>
      <ul className="mt-5 space-y-4">
        {rows.map(([t, n]) => (
          <li key={t}>
            <p className="flex justify-between"><span>{t}</span><span className="font-semibold tabular-nums">{n}%</span></p>
            <p className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-200"><span className={cn("block h-full rounded-full", n < 50 ? "bg-[#dc2626]" : "bg-[#0b1120]")} style={{ width: `${n}%` }} /></p>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-xl bg-[#fef3c7] p-4 font-medium">Start with algebra tonight. It&apos;s where your next marks are.</p>
    </div>
  );
}

function Report() {
  return (
    <div className={cn(panel, "bg-white text-[#0b1120]")}>
      <p className="text-sm text-slate-600">Sunday report</p>
      <p className="mt-1 font-display text-2xl font-semibold">Esi&apos;s week</p>
      <p className="mt-4 text-lg leading-relaxed">
        Esi took four tests this week. Science is getting stronger. English comprehension slipped, mostly on questions that ask
        for a reason.
      </p>
      <p className="mt-4 border-t border-slate-200 pt-4 text-lg leading-relaxed">
        <strong>Something to try:</strong> read one short news story together and ask her “why do you think so?”
      </p>
    </div>
  );
}

function ClassGrid() {
  const topics = [["Ratio", "1111011111"], ["Sets", "1101111011"], ["Angles", "1110110101"], ["Algebra", "0100100010"]];
  return (
    <div className={cn(panel, "bg-[#0b1120] text-white")}>
      <p className="font-display text-lg font-semibold">Basic 9, last quiz</p>
      <ul className="mt-6 space-y-4">
        {topics.map(([t, row]) => (
          <li key={t} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
            <span>{t}</span>
            <span className="grid grid-cols-10 gap-1 sm:gap-1.5" role="img" aria-label={`${row.replaceAll("0", "").length} of 10 students got it`}>
              {Array.from(row, (c, i) => <span key={i} className={cn("h-4 rounded-full border sm:h-5", c === "1" ? "border-[#facc15] bg-[#facc15]" : "border-slate-500")} />)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-7 border-t border-slate-700 pt-5 text-lg">Seven in ten missed algebra. That&apos;s tomorrow&apos;s lesson.</p>
    </div>
  );
}

const ROLES = [
  { who: "For students", title: "Stop revising what you already know.", text: "It feels good to practise your best topic. It won't move your grade. StudyPal finds the topics that cost you marks and puts them at the top of tonight's list.", look: "bg-[#facc15] text-[#020617]", btn: "btn-ink", cta: "Start as a student", href: "/features#students", demo: <WeakTopics /> },
  { who: "For parents", title: "Know how it's going without the interrogation.", text: "Link your child's account and see their results as they come in. Every Sunday you get a short report in plain words: what went well, what slipped, and one thing you can do about it.", look: "bg-[#1e3a8a] text-white", btn: "btn-sun", cta: "Start as a parent", href: "/features#parents", demo: <Report /> },
  { who: "For teachers", title: "Your evenings belong to you.", text: "Build a quiz from the question bank or past papers, set it for the class, and let the marking happen. In the morning you'll know which topic to teach again, and who needs you most.", look: "bg-[#e2e8f0] text-[#020617]", btn: "btn-ink", cta: "Start as a teacher", href: "/features#teachers", demo: <ClassGrid /> },
];

/** Full-size cards that stack over each other while scrolling. */
export function Roles() {
  return (
    <section className="pb-24">
      <div className="wrap">
        <h2 className="title rise max-w-4xl">One student. Three people on the same side.</h2>
        <div className="mt-14 space-y-6">
          {ROLES.map((r, i) => (
            <article key={r.who} style={{ top: `${5.5 + i * 1.25}rem` }} className={cn("overflow-hidden rounded-[2rem] p-6 sm:p-12 lg:sticky lg:p-16", r.look)}>
              <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div>
                  <p className="font-semibold">{r.who}</p>
                  <h3 className="title mt-3 text-[clamp(1.9rem,3.8vw,3.25rem)]!">{r.title}</h3>
                  <p className="lead mt-5 max-w-lg">{r.text}</p>
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Cta href="/register" className={r.btn}>{r.cta}</Cta>
                    <a href={r.href} className="focus rounded py-2 font-semibold underline underline-offset-4">See every tool</a>
                  </div>
                </div>
                {r.demo}
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">Names and scores in these pictures are examples.</p>
      </div>
    </section>
  );
}
