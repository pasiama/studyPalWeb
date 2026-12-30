"use client";

import { BookOpen, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { RichText } from "@/components/app/rich-text";
import { Async, Empty, PageHeader, Section, Tabs, cardClass, rowLinkClass } from "@/components/app/page";
import { GHANAIAN, courseHref, type Course } from "@/lib/app/notes";
import type { Area } from "@/lib/app/routes";
import { CLASSES } from "@/lib/app/syllabus";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { LanguagePicker } from "./language-picker";

/** One subject's lessons for one class, in teaching order. */
export function CourseLessons({ area }: { area: Area }) {
  const { subject, cls } = useParams<{ subject: string; cls: string }>();
  const router = useRouter();
  const course = useApi<Course>(`/notes/${subject}/${cls}`);
  return (
    <div className="space-y-6">
      <PageHeader title={course.data?.name ?? "Lessons"} back={{ href: `/${area}/library`, label: area === "teacher" ? "Lesson notes" : "Library" }} />
      <Tabs label="Class" items={CLASSES.map((c) => ({ label: `Basic ${c}`, href: courseHref(area, subject, c), current: String(c) === cls }))} />
      {course.data?.language && <LanguagePicker key={course.data.slug} course={course.data} onChosen={() => (subject === GHANAIAN ? course.reload() : router.replace(courseHref(area, GHANAIAN, Number(cls))))} />}
      <Async of={course} rows={5} notFound="There are no lessons for this subject.">
        {(c) =>
          c.language === null ? <LanguagePicker course={c} onChosen={course.reload} /> : c.strands.length ? (
            <div className="max-w-3xl space-y-10">
              {c.strands.flatMap((s) =>
                s.topics.map((t) => (
                  <Section key={`${s.number}.${t.number}`} title={t.title}>
                    <p className="-mt-2 text-sm text-muted-foreground">{s.title}</p>
                    <ol className="space-y-3">
                      {t.lessons.map((l, i) => (
                        <li key={l.id}>
                          <Link href={`${courseHref(area, c.slug, c.classNumber)}/${l.id}`} className={cn(cardClass, rowLinkClass, "flex items-center gap-4")}>
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground tabular-nums">{i + 1}</span>
                            <span className="min-w-0 flex-1 space-y-1">
                              <span className="block font-display text-lg leading-snug font-semibold">{l.title}</span>
                              <span className="block text-sm text-muted-foreground"><RichText text={l.intro} inline /></span>
                              {l.status === "review" && <span className="block text-sm font-medium text-brand-ink">Waiting for review. Students can&apos;t see it yet.</span>}
                            </span>
                            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </Section>
                )),
              )}
            </div>
          ) : (
            <Empty icon={BookOpen} title={`No lessons for ${c.className} yet`}>They&apos;re being written. Try another class.</Empty>
          )
        }
      </Async>
    </div>
  );
}
