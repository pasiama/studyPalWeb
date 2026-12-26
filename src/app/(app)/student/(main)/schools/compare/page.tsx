"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Async, Empty, PageHeader, SearchField, cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import type { SchoolRow } from "@/lib/app/student";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { School as SchoolIcon } from "lucide-react";

type Side = { id: string; name: string; studentCount: number; avgScore: number; subjects: Record<string, number> };
type Comparison = { schoolA: Side; schoolB: Side; comparison: { subject: string; schoolA: number; schoolB: number }[] };

const hasTests = (s: Side, subject: string) => (subject === "All subjects" ? Object.keys(s.subjects).length > 0 : subject in s.subjects);
const FILL = { a: "bg-panel dark:bg-primary", b: "bg-slate-500 dark:bg-slate-400" };

export default function ComparePage() {
  const router = useRouter();
  const params = useSearchParams();
  const a = params.get("a");
  const b = params.get("b");
  const ready = a && b;
  const result = useApi<Comparison>(ready ? `/schools/compare?${new URLSearchParams({ schoolA: a, schoolB: b })}` : null);

  const choose = (side: "a" | "b", id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set(side, id);
    else next.delete(side);
    router.replace(`/student/schools/compare?${next}`, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Compare schools" back={{ href: "/student/schools", label: "All schools" }} />
      <div className="grid gap-4 md:grid-cols-2">
        <Picker label="First school" id={a} other={b} onPick={(id) => choose("a", id)} />
        <Picker label="Second school" id={b} other={a} onPick={(id) => choose("b", id)} />
      </div>
      {ready && (
        <Async of={result} notFound="One of these schools couldn't be found.">
          {(r) => (
            <div className={cn(cardClass, "space-y-6")}>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {([["a", r.schoolA], ["b", r.schoolB]] as const).map(([side, s]) => (
                  <li key={side} className="flex items-center gap-2">
                    <span className={cn("h-3 w-5 rounded-full", FILL[side])} aria-hidden /> {s.name}
                  </li>
                ))}
              </ul>
              {[{ subject: "All subjects", schoolA: r.schoolA.avgScore, schoolB: r.schoolB.avgScore }, ...r.comparison].map((row) => (
                <div key={row.subject} className="space-y-1.5">
                  <h2 className="font-medium">{row.subject}</h2>
                  <Bar fill={FILL.a} name={r.schoolA.name} value={hasTests(r.schoolA, row.subject) ? row.schoolA : null} />
                  <Bar fill={FILL.b} name={r.schoolB.name} value={hasTests(r.schoolB, row.subject) ? row.schoolB : null} />
                </div>
              ))}
            </div>
          )}
        </Async>
      )}
      {!ready && <Empty icon={SchoolIcon} title="Pick two schools">You&apos;ll see how they do in each subject.</Empty>}
    </div>
  );
}

function Bar({ fill, name, value }: { fill: string; name: string; value: number | null }) {
  return (
    <div className="grid grid-cols-[1fr_5.5rem] items-center gap-3">
      <div className="h-3 rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full rounded-full", fill)} style={{ width: `${value ?? 0}%` }} />
      </div>
      <p className="text-right text-sm tabular-nums">
        <span className="sr-only">{name}: </span>
        {value === null ? "No tests" : `${Math.round(value)}%`}
      </p>
    </div>
  );
}

function Picker({ label, id, other, onPick }: { label: string; id: string | null; other: string | null; onPick: (id: string | null) => void }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const { data: school } = useApi<{ id: string; name: string }>(id ? `/schools/${id}` : null);
  const found = useApi<SchoolRow[]>(!id && query.length >= 2 ? `/schools?search=${encodeURIComponent(query)}` : null);

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  return (
    <div className={cn(cardClass, "space-y-3")}>
      <p className="text-sm font-medium">{label}</p>
      {id ? (
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-lg font-semibold">{school?.name ?? "Chosen school"}</p>
          <Button variant="outline" className="h-10 rounded-xl px-4" onClick={() => onPick(null)}>Change</Button>
        </div>
      ) : (
        <>
          <SearchField label={`Search for the ${label.toLowerCase()}`} placeholder="Type a school name" value={text} onChange={(e) => setText(e.target.value)} />
          {query.length >= 2 && (
            <Async of={found} rows={1}>
              {(all) => {
                const list = all.filter((s) => s.id !== other).slice(0, 6);
                return list.length ? (
                  <ul>
                    {list.map((s) => (
                      <li key={s.id}>
                        <button type="button" onClick={() => onPick(s.id)} className="flex min-h-11 w-full items-center rounded-lg px-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
                          {s.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No schools match. Check the spelling.</p>
                );
              }}
            </Async>
          )}
        </>
      )}
    </div>
  );
}
