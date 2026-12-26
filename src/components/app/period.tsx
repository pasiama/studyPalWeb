"use client";

import { useState } from "react";
import { Notice } from "@/components/app/form";
import { Async, selectClass } from "@/components/app/page";
import type { Query } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

/** A period is kept as the query the backend reads: `days=30`, `year=2026` or this. */
export const ALL_TIME = "period=all";
const RECENT = [7, 30, 40, 90].map((d) => [`days=${d}`, `Last ${d} days`]);

/** Chooses how far back a page looks. `years` are the ones that have records. */
export function PeriodSelect({ years = [], value, onChange }: { years?: number[]; value: string; onChange: (period: string) => void }) {
  return (
    <select aria-label="Period" className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value={ALL_TIME}>All time</option>
      {RECENT.map(([query, label]) => <option key={query} value={query}>{label}</option>)}
      {years.map((y) => <option key={y} value={`year=${y}`}>{y}</option>)}
    </select>
  );
}

/** Like Async, but keeps the last numbers in place, dimmed, while another period loads. */
export function KeepAsync<T>({ of, children, ...rest }: React.ComponentProps<typeof Async<T>>) {
  const { shown, waiting } = useKept(of);
  return (
    <Async of={{ ...of, data: shown }} {...rest}>
      {(data) => (
        <div className={cn("space-y-8 transition-opacity", waiting && !of.error && "opacity-50")} aria-busy={waiting && !of.error}>
          {waiting && of.error && <Notice>{of.error} The numbers below are still for the period you had before.</Notice>}
          {children(data)}
        </div>
      )}
    </Async>
  );
}

/** The last answer, and whether it's standing in while a new one loads. */
export function useKept<T>(query: Query<T>) {
  const [last, setLast] = useState(query.data);
  if (query.data !== undefined && query.data !== last) setLast(query.data);
  return { shown: query.data ?? last, waiting: query.data === undefined && last !== undefined };
}
