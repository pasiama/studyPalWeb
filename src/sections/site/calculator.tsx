"use client";

import { useState } from "react";
import { Bundles, COSTS, PACKS } from "./bundles";

const FIELDS = [
  { id: "explanation", label: "Questions explained", max: 60 },
  { id: "essay", label: "Essays marked", max: 20 },
  { id: "quiz", label: "Quizzes made by AI", max: 20 },
] as const;

export function Calculator() {
  const [n, setN] = useState({ explanation: 12, essay: 4, quiz: 2 });
  const need = FIELDS.reduce((sum, f) => sum + n[f.id] * COSTS[f.id], 0);
  const pack = PACKS.find((p) => p.credits >= need);

  return (
    <section className="band bg-secondary">
      <div className="wrap">
        <h2 className="title max-w-3xl">Work out your month before you spend a cedi.</h2>
        <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-8">
            {FIELDS.map((f) => (
              <div key={f.id}>
                <label htmlFor={f.id} className="flex justify-between gap-4 text-lg">
                  <span>{f.label} <span className="text-muted-foreground">({COSTS[f.id]} credits each)</span></span>
                  <strong className="font-display text-2xl tabular-nums">{n[f.id]}</strong>
                </label>
                <input
                  id={f.id} type="range" min={0} max={f.max} value={n[f.id]}
                  onChange={(e) => setN({ ...n, [f.id]: Number(e.target.value) })}
                  className="focus mt-2 h-11 w-full cursor-pointer accent-[#ca8a04]"
                />
              </div>
            ))}
          </div>
          <p aria-live="polite">
            <span className="block font-display text-7xl font-bold tracking-tighter tabular-nums sm:text-8xl">{need.toLocaleString("en")}</span>
            <span className="lead">{pack ? `credits. The ${pack.name} bundle covers it for GH₵${pack.price}.` : "credits. That's more than one Mega bundle, so you'd top up twice."}</span>
          </p>
        </div>
        <div className="mt-14"><Bundles pick={pack?.name} /></div>
      </div>
    </section>
  );
}
