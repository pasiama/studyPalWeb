import { Cta } from "./site/ui";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const CTASection = () => (
  <section className="overflow-hidden bg-[#facc15] text-[#020617]">
    <div className="wrap band">
      <h2 className="rise font-display text-[clamp(2.7rem,8.4vw,7.5rem)] leading-[0.95] font-bold tracking-[-0.05em] text-balance">
        Aggregate 6 starts on an ordinary Tuesday.
      </h2>
      <ul aria-hidden className="mt-12 flex gap-1.5 sm:gap-3">
        {DAYS.map((d) => (
          <li key={d} className={`flex h-9 flex-1 items-center justify-center rounded-full border-2 border-[#020617] text-xs font-bold sm:h-14 sm:text-lg ${d === "Tue" ? "bg-[#020617] text-[#facc15]" : ""}`}>{d}</li>
        ))}
      </ul>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-8">
        <p className="lead max-w-xl">One lesson, ten questions, one mistake you&apos;ll never make again. Do that tonight, and tomorrow is already easier.</p>
        <Cta href="/register" className="btn-ink text-lg">Start with one lesson</Cta>
      </div>
    </div>
  </section>
);
