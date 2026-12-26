"use client";

import { useParams } from "next/navigation";
import { ActionLink, Async, Meter, PageHeader, Section, cardClass } from "@/components/app/page";
import { Stats } from "@/components/app/stats";
import { plural } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type SchoolDetails = {
  id: string;
  name: string;
  level: string | null;
  location: string;
  studentCount: number;
  teacherCount: number;
  avgScore: number;
  rank: number | null;
  totalSubmissions: number;
  subjects: { name: string; avgScore: number; passRate: number }[];
  topics: { subject: string; topic: string; total: number; rate: number }[];
  trend: { month: string; avgScore: number }[];
};

const monthName = (m: string) => new Date(`${m}-15`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

export default function SchoolPage() {
  const { id } = useParams<{ id: string }>();
  const school = useApi<SchoolDetails>(`/schools/${id}/analytics`);
  return (
    <Async of={school} rows={5} notFound="We couldn't find this school.">
      {(s) => (
        <div className="space-y-8">
          <PageHeader
            title={s.name}
            back={{ href: "/student/schools", label: "All schools" }}
            action={<ActionLink href={`/student/schools/compare?a=${s.id}`} variant="outline">Compare</ActionLink>}
          >
            {[s.level, s.location].filter(Boolean).join(", ")}
          </PageHeader>
          <Stats
            items={[
              { label: "Average score", value: s.totalSubmissions ? `${Math.round(s.avgScore)}%` : "No tests yet" },
              { label: "Students", value: String(s.studentCount) },
              { label: "Teachers", value: String(s.teacherCount) },
              { label: "Tests taken", value: String(s.totalSubmissions) },
            ]}
          />
          {s.subjects.length > 0 && (
            <Section title="Subjects, strongest first">
              <ul className={cn(cardClass, "space-y-5")}>
                {s.subjects.map((x) => (
                  <li key={x.name} className="space-y-2">
                    <div className="flex justify-between gap-4">
                      <span className="font-medium">{x.name}</span>
                      <span className="tabular-nums">{Math.round(x.avgScore)}%</span>
                    </div>
                    <Meter value={Math.round(x.avgScore)} label={`${x.name} average score`} />
                    <p className="text-sm text-muted-foreground">{Math.round(x.passRate)}% of tests scored 60% or more</p>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {s.trend.length > 1 && (
            <Section title="Average score by month">
              <dl className={cn(cardClass, "space-y-3")}>
                {s.trend.map((t) => (
                  <div key={t.month} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-3">
                    <dt className="text-sm text-muted-foreground">{monthName(t.month)}</dt>
                    <dd className="contents">
                      <Meter value={Math.round(t.avgScore)} label={`${monthName(t.month)} average`} />
                      <span className="text-right tabular-nums">{Math.round(t.avgScore)}%</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          {s.topics.length > 0 && (
            <Section title="Hardest topics here">
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {s.topics.toSorted((a, b) => a.rate - b.rate).slice(0, 8).map((t) => (
                  <li key={`${t.subject}-${t.topic}`} className="flex justify-between gap-4 p-4 sm:px-5">
                    <span>
                      <span className="block font-medium">{t.topic}</span>
                      <span className="text-sm text-muted-foreground">{t.subject}, {plural(t.total, "answer")}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{Math.round(t.rate)}% correct</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </Async>
  );
}
