"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Cta } from "./ui";

const KEY = "BDACABDCCADBBCADACDB";
const LETTERS = "ABCD";
const START = 4;
const ROWS = 10;
const spot = (i: number, o: number) => ({ x: 74 + Math.floor(i / ROWS) * 262 + o * 48, y: 176 + (i % ROWS) * 47 });

/** An objective sheet that a pencil fills in, question by question, until it earns a grade 1. */
function Sheet() {
  const still = useReducedMotion();
  const [count, setCount] = useState(START);
  const done = still ? KEY.length : count;

  useEffect(() => {
    if (still || count >= KEY.length) return;
    const t = setTimeout(() => setCount(count + 1), count === START ? 900 : 480);
    return () => clearTimeout(t);
  }, [count, still]);

  const last = Math.min(done, KEY.length - 1);
  const tip = spot(last, LETTERS.indexOf(KEY[last]));
  const finished = done >= KEY.length;

  return (
    <svg viewBox="0 0 580 720" className="block w-full overflow-visible" role="img" aria-label="An exam answer sheet being shaded in, then marked with a grade 1">
      <rect x="14" y="18" width="560" height="700" rx="10" fill="#a16207" opacity=".28" />
      <rect width="560" height="700" rx="10" fill="#fff" />
      <g fill="#0b1120" fontFamily="var(--font-heading)">
        <text x="34" y="58" fontSize="25" fontWeight="700">Objective test</text>
        <text x="34" y="84" fontSize="15" fill="#475569">Mathematics. Shade one answer for each question.</text>
        <path d="M34 112H526" stroke="#0b1120" strokeWidth="2" />
        {Array.from(KEY, (answer, i) => (
          <g key={i}>
            <text x={spot(i, 0).x - 32} y={spot(i, 0).y + 6} fontSize="16" fontWeight="600" textAnchor="middle">{i + 1}</text>
            {Array.from(LETTERS, (l, o) => {
              const p = spot(i, o);
              const on = l === answer && i < done;
              return (
                <g key={l}>
                  <rect x={p.x - 19} y={p.y - 12} width="38" height="24" rx="12" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
                  <rect
                    x={p.x - 19} y={p.y - 12} width="38" height="24" rx="12" fill="#0b1120"
                    style={{ clipPath: on ? "inset(0)" : "inset(0 100% 0 0)", transition: "clip-path .3s ease-out" }}
                  />
                  <text x={p.x} y={p.y + 5} fontSize="13" fontWeight="700" textAnchor="middle" fill={on ? "#fff" : "#64748b"}>{l}</text>
                </g>
              );
            })}
          </g>
        ))}
      </g>

      <g style={{ opacity: finished ? 1 : 0, transform: finished ? "none" : "scale(1.5) rotate(-12deg)", transformOrigin: "474px 62px", transition: "all .45s cubic-bezier(.2,1.4,.4,1) .35s" }}>
        <path d="M474 18c34-4 58 14 56 42-2 30-30 46-60 42-32-4-50-24-44-50 6-24 30-36 62-32" fill="none" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />
        <path d="M463 48l16-12v50" fill="none" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      <g style={{ transform: finished ? "translate(420px, 662px) rotate(28deg)" : `translate(${tip.x}px, ${tip.y}px)`, transition: "transform .42s cubic-bezier(.5,0,.2,1)" }}>
        <g transform="rotate(38)">
          <path d="M0 0l-11-32h22z" fill="#f3d9b1" />
          <path d="M0 0l-4-12h8z" fill="#0b1120" />
          <path d="M-11-32h22v-190h-22z" fill="#2563eb" />
          <path d="M-11-32h7v-190h-7z" fill="#60a5fa" />
          <path d="M5-32h6v-190h-6z" fill="#1d4ed8" />
          <path d="M-11-222h22v-16h-22z" fill="#cbd5e1" />
          <path d="M-11-238h22v-14q0-10-11-10t-11 10z" fill="#fb7185" />
        </g>
      </g>
    </svg>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#facc15] text-[#020617]">
      <div className="wrap grid items-center gap-x-10 pt-32 lg:min-h-svh lg:grid-cols-[1.12fr_1fr] lg:pt-20">
        <div className="relative z-10 pb-14 lg:py-16">
          <h1 className="font-display text-[clamp(2.9rem,7.2vw,6.4rem)] leading-[0.95] font-bold tracking-[-0.05em] text-balance">
            Walk into the exam hall knowing the answers.
          </h1>
          <p className="lead mt-7 max-w-xl">
            StudyPal teaches the lesson, sets the questions, marks the work and shows you what to fix next. All of it in one
            place, made in Ghana for BECE and WASSCE.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Cta href="/register" className="btn-ink">Start learning</Cta>
            <a href="#try" className="btn btn-line">Try three questions first</a>
          </div>
        </div>
        <div className="mx-auto -mb-40 w-full max-w-md rotate-[5deg] sm:max-w-lg lg:-mr-10 lg:mb-[-12%] lg:max-w-none lg:translate-y-10">
          <Sheet />
        </div>
      </div>
    </section>
  );
}
