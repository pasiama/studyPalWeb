"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { ShowMore } from "@/components/app/show-more";

export type ResultRow = { key: string; href: string; title: string; detail: string; score: number; note?: string | null };

/** Test results, one link per row with the score on the right. Long lists open in steps. */
export function ResultRows({ rows }: { rows: ResultRow[] }) {
  return (
    <ShowMore items={rows} noun="results">
      {(shown) => (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {shown.map((r) => (
            <li key={r.key}>
              <Link
                href={r.href}
                className="flex items-center gap-4 p-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.title}</span>
                  <span className="block text-sm text-muted-foreground">{r.detail}</span>
                </span>
                <span className="text-right">
                  <span className="block font-display font-semibold tabular-nums">{r.score}%</span>
                  {r.note && <span className="block text-sm text-muted-foreground">{r.note}</span>}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ShowMore>
  );
}
