"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useRef } from "react";
import { Logo } from "@/components/app/logo";

type Scrap = { x: number; y: number; turn: number; look: string; head: string; body: string };

// x and y are how far each scrap lies from the middle, as a share of the stage.
const SCRAPS: Scrap[] = [
  { x: -27, y: -25, turn: -7, look: "bg-[#991b1b] text-white", head: "Video, 43 minutes", body: "“Skip to 12:40 for the part you need.”" },
  { x: 26, y: -28, turn: 6, look: "bg-[#dcfce7] text-[#052e16]", head: "Form 3 group, 214 unread", body: "“Pls who has the answers to number 7?”" },
  { x: -26, y: 23, turn: 5, look: "bg-[#fef3c7] text-[#451a03]", head: "Past questions, page 112", body: "“7. C” And not one word about why." },
  { x: 26, y: 20, turn: -5, look: "bg-[#e2e8f0] text-[#0f172a]", head: "Chatbot", body: "“Great question! In the US curriculum…”" },
  { x: 1, y: 36, turn: 2, look: "bg-[#dbeafe] text-[#172554]", head: "Exercise book", body: "Handed in on Monday. Still not marked." },
];

/**
 * A straight ramp from 0 to 1. Written as a function because Motion hands range-based opacity
 * to the browser's own scroll timeline, which gets the timing wrong for this sticky section.
 */
const ramp = (from: number, to: number) => (v: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));
const fadeOut = (from: number, to: number) => (v: number) => 1 - ramp(from, to)(v);

const scrapClass = "w-[42vw] max-w-72 rounded-2xl p-4 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.5)] sm:p-6";

function ScrapBody({ s }: { s: Scrap }) {
  return (
    <>
      <p className="font-display text-sm font-semibold sm:text-lg">{s.head}</p>
      <p className="mt-1.5 text-[0.8rem] leading-snug sm:text-base">{s.body}</p>
    </>
  );
}

function Flying({ s, p }: { s: Scrap; p: MotionValue<number> }) {
  const x = useTransform(p, [0.12, 0.6], [`${s.x}cqw`, "0cqw"]);
  const y = useTransform(p, [0.12, 0.6], [`${s.y}cqh`, "0cqh"]);
  const rotate = useTransform(p, [0.12, 0.6], [s.turn, 0]);
  const scale = useTransform(p, [0.12, 0.6], [1, 0.5]);
  const opacity = useTransform(p, fadeOut(0.5, 0.6));
  return (
    <motion.li style={{ x, y, rotate, scale, opacity }} className={`absolute ${scrapClass} ${s.look}`}>
      <ScrapBody s={s} />
    </motion.li>
  );
}

const JOBS = ["Learn the topic", "Practise real questions", "See why you missed one", "Get your essay marked", "Know what to fix next"];

function OneCard() {
  return (
    <div className="w-[min(84vw,25rem)] rounded-3xl bg-[#facc15] p-7 text-[#020617] sm:p-9">
      <Logo className="[&>span:first-child]:bg-[#020617] [&_svg]:text-[#facc15]" />
      <ul className="mt-6 space-y-3.5">
        {JOBS.map((j, i) => (
          <li key={j} className="flex items-center gap-3 font-medium sm:text-lg">
            <span className="flex h-6 w-10 shrink-0 items-center justify-center rounded-full bg-[#020617] text-xs font-bold text-white">{"ABCDE"[i]}</span>
            {j}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Five scattered study tools fly together into one as the reader scrolls. */
export function Gather() {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const before = useTransform(p, fadeOut(0.16, 0.32));
  const after = useTransform(p, ramp(0.54, 0.66));
  const cardScale = useTransform(p, [0.52, 0.72], [0.6, 1]);

  if (still) {
    return (
      <section className="band bg-[#0b1120] text-white">
        <div className="wrap space-y-10">
          <h2 className="title max-w-3xl">One exam shouldn&apos;t need five places to study for it.</h2>
          <ul className="flex flex-wrap gap-4">
            {SCRAPS.map((s) => <li key={s.head} className={`${scrapClass} ${s.look}`}><ScrapBody s={s} /></li>)}
          </ul>
          <OneCard />
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative h-[280vh] bg-[#0b1120] text-white">
      <div className="@container-size sticky top-0 flex h-svh items-center justify-center overflow-hidden">
        <motion.h2 style={{ opacity: before }} className="title absolute max-w-[17ch] px-5 text-center text-[clamp(1.75rem,4.4vw,3.6rem)]!">
          One exam shouldn&apos;t need five places to study for it.
        </motion.h2>
        <ul className="contents">
          {SCRAPS.map((s) => <Flying key={s.head} s={s} p={p} />)}
        </ul>
        <motion.div style={{ opacity: after, scale: cardScale }} className="absolute flex flex-col items-center gap-8">
          <p className="title text-center text-[clamp(1.75rem,4.4vw,3.6rem)]!">So we put them in one.</p>
          <OneCard />
        </motion.div>
      </div>
    </section>
  );
}
