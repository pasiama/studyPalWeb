"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Async, PageHeader, Tabs, selectClass } from "@/components/app/page";
import { SyllabusContents, SyllabusUnit } from "@/components/app/teacher/syllabus";
import { CLASSES, subStrandTitle, unitsOf, type Syllabus } from "@/lib/app/syllabus";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function SubjectSyllabusPage() {
  const { subject } = useParams<{ subject: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const cls = CLASSES.find((c) => String(c) === params.get("class")) ?? CLASSES[0];
  const syllabus = useApi<Syllabus>(`/syllabus/${subject}/${cls}`);
  const base = `/teacher/syllabus/${subject}`;
  const href = (at: string) => `${base}?class=${cls}&at=${at}`;

  return (
    <div className="space-y-6">
      <PageHeader title={syllabus.data?.name ?? "Syllabus"} back={{ href: "/teacher/syllabus", label: "All subjects" }}>
        {syllabus.data && `${syllabus.data.curriculum}, ${syllabus.data.publisher}`}
      </PageHeader>
      <Tabs label="Class" items={CLASSES.map((c) => ({ label: `Basic ${c}`, href: `${base}?class=${c}`, current: c === cls }))} />
      <Async of={syllabus} rows={6} notFound="There is no syllabus for this subject.">
        {(data) => {
          const units = unitsOf(data);
          const index = Math.max(0, units.findIndex((u) => u.at === params.get("at")));
          const unit = units[index];
          return (
            <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
              <select aria-label="Strand and sub-strand" className={cn(selectClass, "w-full lg:hidden")} value={unit.at} onChange={(e) => router.replace(href(e.target.value), { scroll: false })}>
                {data.strands.map((s) => (
                  <optgroup key={s.number} label={`Strand ${s.number}: ${s.title}`}>
                    {s.subStrands.map((x) => <option key={x.number} value={`${s.number}.${x.number}`}>{s.number}.{x.number} {subStrandTitle(x)}</option>)}
                  </optgroup>
                ))}
              </select>
              <SyllabusContents strands={data.strands} current={unit.at} href={href} />
              <SyllabusUnit key={`${cls}-${unit.at}`} unit={unit} previous={units[index - 1]} next={units[index + 1]} href={href} french={data.slug === "french"} />
            </div>
          );
        }}
      </Async>
    </div>
  );
}
