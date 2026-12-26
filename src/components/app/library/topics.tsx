"use client";

import { BookOpen } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Async, Empty, PageHeader, cardClass, rowLinkClass, selectClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import type { Area } from "@/lib/app/routes";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Named = { id: string; name: string };
type TopicRow = {
  id: string;
  slug: string;
  topic: string;
  strand: string | null;
  term: number | null;
  week: number | null;
  class_levels: Named;
};

export function SubjectTopics({ area }: { area: Area }) {
  const { id } = useParams<{ id: string }>();
  const { data: subjects } = useApi<Named[]>("/curriculum/subjects");
  const { data: levels } = useApi<Named[]>("/curriculum/class-levels");
  const [level, setLevel] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);

  const query = new URLSearchParams({ subject_id: id, page: String(page), limit: "24" });
  if (level) query.set("class_level_id", level);
  if (term) query.set("term", term);
  const topics = useApi<TopicRow[], { data: TopicRow[]; totalPages: number }>(`/curriculum/topics?${query}`);
  const pages = topics.body?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <PageHeader title={subjects?.find((s) => s.id === id)?.name ?? "Lesson notes"} back={{ href: `/${area}/library`, label: "All subjects" }} />
      <div className="flex flex-wrap gap-3">
        <select aria-label="Class" className={selectClass} value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}>
          <option value="">All classes</option>
          {levels?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select aria-label="Term" className={selectClass} value={term} onChange={(e) => { setTerm(e.target.value); setPage(1); }}>
          <option value="">All terms</option>
          {[1, 2, 3].map((t) => <option key={t} value={t}>Term {t}</option>)}
        </select>
      </div>
      <Async of={topics} rows={5}>
        {(rows) =>
          rows.length ? (
            <>
              <ul className="grid gap-3 md:grid-cols-2">
                {rows.map((t) => (
                  <li key={t.id}>
                    <Link href={`/${area}/library/topics/${encodeURIComponent(t.slug)}`} className={cn(cardClass, rowLinkClass, "block h-full space-y-1")}>
                      <span className="block font-display text-lg font-semibold">{t.topic}</span>
                      <span className="block text-sm text-muted-foreground">
                        {[t.class_levels?.name, t.term && `Term ${t.term}`, t.week && `Week ${t.week}`].filter(Boolean).join(", ")}
                      </span>
                      {t.strand && <span className="block text-sm text-muted-foreground">{t.strand}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <nav aria-label="Pages" className="flex items-center justify-between gap-3">
                  <Button variant="outline" className="h-11 rounded-xl px-5" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                  <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
                  <Button variant="outline" className="h-11 rounded-xl px-5" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
                </nav>
              )}
            </>
          ) : (
            <Empty icon={BookOpen} title="No topics here yet">{level || term ? "Try another class or term." : "Notes for this subject are still being written."}</Empty>
          )
        }
      </Async>
    </div>
  );
}
