"use client";

import { useEffect, useId, useRef, useState } from "react";

const H = 240;
const PAD = { top: 16, right: 20, bottom: 30, left: 44 };

export type TrendPoint = { key: string; score: number; date: string; title?: string };

/** More points than this can't be told apart. */
const MOST = 60;

/** Test scores over time, one point per test, oldest first. */
export function ScoreTrend({ tests }: { tests: TrendPoint[] }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<number | null>(null);
  // Drawn at its real width, so labels stay readable on a phone.
  const [W, setWidth] = useState(720);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    watch.observe(svg.current!);
    return () => watch.disconnect();
  }, []);

  const rows = tests.slice(-MOST);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const points = rows.map((r, i) => ({
    ...r,
    x: PAD.left + (rows.length === 1 ? plotW / 2 : (i / (rows.length - 1)) * plotW),
    y: PAD.top + (1 - r.score / 100) * plotH,
  }));
  const point = active === null ? null : points[active];

  const nearest = (clientX: number) => {
    const box = svg.current!.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * W;
    setActive(points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0));
  };

  return (
    <figure className="space-y-3">
      <div className="relative">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-labelledby={id}
          tabIndex={0}
          className="w-full rounded-lg text-brand-ink focus-visible:outline-2 focus-visible:outline-ring"
          onPointerMove={(e) => nearest(e.clientX)}
          onPointerDown={(e) => nearest(e.clientX)}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            setActive((a) => Math.max(0, Math.min(points.length - 1, a === null ? (step > 0 ? 0 : points.length - 1) : a + step)));
          }}
        >
          <title id={id}>{`Scores in ${rows.length} tests, from ${points[0].score}% to ${points.at(-1)!.score}%`}</title>
          {[0, 50, 100].map((v) => {
            const y = PAD.top + (1 - v / 100) * plotH;
            return (
              <g key={v}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="stroke-border" />
                <text x={PAD.left - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground text-xs">{v}%</text>
              </g>
            );
          })}
          <text x={PAD.left} y={H - 6} className="fill-muted-foreground text-xs">{rows[0].date}</text>
          {rows.length > 1 && (
            <text x={W - PAD.right} y={H - 6} textAnchor="end" className="fill-muted-foreground text-xs">{rows.at(-1)!.date}</text>
          )}
          {point && <line x1={point.x} x2={point.x} y1={PAD.top} y2={PAD.top + plotH} className="stroke-muted-foreground" />}
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
          {points.map((p, i) => (
            <circle key={p.key} cx={p.x} cy={p.y} r={(i === active ? 7 : 5) - (rows.length > 25 ? 1.5 : 0)} fill="currentColor" className="stroke-card" strokeWidth={2} />
          ))}
        </svg>
        {point && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-xl border bg-popover px-3 py-2 text-sm shadow-md"
            style={{ left: `clamp(5.5rem, ${(point.x / W) * 100}%, calc(100% - 5.5rem))`, top: point.y > H / 2 ? 0 : "auto", bottom: point.y > H / 2 ? "auto" : 0 }}
          >
            <p className="font-semibold">{point.score}%</p>
            {point.title && <p className="truncate">{point.title}</p>}
            <p className="text-muted-foreground">{point.date}</p>
          </div>
        )}
      </div>
      {tests.length > MOST && <figcaption className="text-sm text-muted-foreground">The latest {MOST} of {tests.length} tests.</figcaption>}
      <p className="sr-only" aria-live="polite">{point && [point.title, `${point.score}%`, point.date].filter(Boolean).join(", ")}</p>
    </figure>
  );
}
