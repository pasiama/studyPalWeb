"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";

type Card = { src: string; w: number; h: number; title: string; at: string; alt: string };

const TOP: Card[] = [
  { src: "solar-eclipse", w: 1100, h: 458, title: "Eclipses: when the sky goes dark", at: "Science, Basic 9", alt: "Sun, Moon and Earth in a line, with the umbra and penumbra labelled" },
  { src: "two-lines-a", w: 1100, h: 961, title: "Two lines on one graph", at: "Mathematics, Basic 9", alt: "Two straight lines crossing on one graph" },
  { src: "nitrogen-cycle", w: 1100, h: 688, title: "The nitrogen cycle", at: "Science, Basic 9", alt: "The nitrogen cycle drawn through air, plants and soil" },
  { src: "before-after-1960", w: 1100, h: 489, title: "One man, many powers: the Constitution of 1960", at: "Social Studies, Basic 8", alt: "Two charts of who governed Ghana before and after 1 July 1960" },
  { src: "heart-section", w: 1100, h: 642, title: "The circulatory system", at: "Science, Basic 9", alt: "A section through the heart with every part labelled" },
];
const LOW: Card[] = [
  { src: "helping-devices", w: 1100, h: 628, title: "A computer for everybody: technology that opens doors", at: "Computing, Basic 8", alt: "Six assistive devices, such as a braille display and a joystick" },
  { src: "newton-laws", w: 1100, h: 458, title: "Newton's three laws of motion", at: "Science, Basic 9", alt: "A stopping bus, two carts and a rocket showing Newton's laws" },
  { src: "lagoon-web", w: 1100, h: 660, title: "Ecosystems: everyone needs someone", at: "Science, Basic 9", alt: "A food web in a Ghanaian lagoon" },
  { src: "comet-orbit", w: 1100, h: 526, title: "Rocks, ice and fire: the small bodies of the solar system", at: "Science, Basic 9", alt: "The long oval orbit of a comet around the Sun" },
  { src: "two-metamorphoses", w: 1100, h: 514, title: "The grasshopper: a cycle with no pupa", at: "Science, Basic 9", alt: "Life cycles of a grasshopper and a housefly compared" },
];
const TITLES = [
  "The seventh no: what makes a good entrepreneur?",
  "Alone with a goat: monologue and dialogue",
  "SSNIT: saving for the day you stop working",
  "The day the Queen stepped back",
  "Why the butterfly doesn't look crooked",
  "Burning eyes, stiff neck: when computers make you ill",
  "One pot, five people: food for everyone in the family",
  "Counting with lamps: from decimal to binary and back",
  "The pot that burst: clay and paper pulp",
  "Unbalanced forces and lazy objects",
];

function Row({ cards }: { cards: Card[] }) {
  return cards.map((c) => (
    <figure key={c.src} className="flex w-max shrink-0 flex-col">
      <Image src={`/site/${c.src}.webp`} alt={c.alt} width={c.w} height={c.h} sizes="560px" className="h-44 w-auto max-w-none rounded-2xl bg-white sm:h-64" />
      <figcaption className="mt-3 max-w-xs text-sm sm:max-w-sm sm:text-base">
        <span className="font-semibold">{c.title}</span>
        <span className="block text-slate-400">{c.at}</span>
      </figcaption>
    </figure>
  ));
}

export function Lessons() {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const left = useTransform(scrollYProgress, [0, 1], ["2%", "-42%"]);
  const right = useTransform(scrollYProgress, [0, 1], ["-42%", "0%"]);
  const track = "flex w-max items-start gap-5 px-5 sm:gap-8";

  return (
    <section ref={ref} id="lessons" className="band overflow-hidden bg-[#0b1120] text-white">
      <div className="wrap">
        <h2 className="title rise max-w-4xl">Lessons somebody actually wanted to write.</h2>
        <p className="lead mt-6 max-w-2xl text-slate-300">
          Notes shouldn&apos;t read like a photocopy of a photocopy. Ours tell a story, draw the picture, work the example and
          then ask you a question. Each one follows the Basic 7 to 9 syllabus.
        </p>
      </div>

      <div className={still ? "mt-14 space-y-10 overflow-x-auto" : "mt-14 space-y-10"}>
        <motion.div style={still ? undefined : { x: left }} className={track}><Row cards={TOP} /></motion.div>
        <motion.div style={still ? undefined : { x: right }} className={track}><Row cards={LOW} /></motion.div>
      </div>

      <dl className="wrap mt-20 grid gap-10 sm:grid-cols-3">
        {[["900+", "lessons across seven subjects"], ["3,400+", "examples worked line by line"], ["2,000+", "pictures drawn for these lessons"]].map(([n, t]) => (
          <div key={t} className="flex flex-col-reverse justify-end">
            <dt className="mt-2 text-lg text-slate-300">{t}</dt>
            <dd className="font-display text-6xl font-bold tracking-tighter text-[#facc15] lg:text-8xl">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-20 overflow-hidden border-y border-slate-700 py-5">
        <div className="slide flex w-max">
          {[0, 1].map((n) => (
            <ul key={n} aria-hidden={n === 1} className="flex shrink-0">
              {TITLES.map((t) => (
                <li key={t} className="flex items-center font-display text-lg whitespace-nowrap sm:text-2xl">
                  {t}
                  <span aria-hidden className="mx-7 h-4 w-7 rounded-full bg-[#facc15]" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
