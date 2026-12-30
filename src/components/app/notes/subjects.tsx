"use client";

import Link from "next/link";
import { useAuth } from "@/components/app/auth-provider";
import { Section, cardClass, rowLinkClass } from "@/components/app/page";
import { plural } from "@/lib/app/format";
import { classOf, courseHref, type NotesSubject } from "@/lib/app/notes";
import type { Area } from "@/lib/app/routes";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

/** Subjects with StudyPal's own lessons. Shows nothing until there are some. */
export function LessonSubjects({ area }: { area: Area }) {
  const { user } = useAuth();
  const { data } = useApi<NotesSubject[]>("/notes");
  if (!data?.length) return null;
  const own = area === "student" ? classOf(user?.class) : null;
  return (
    <Section title="StudyPal lessons">
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {data.map((s) => {
          const cls = s.classes.find((c) => c.number === own && c.lessons) ?? s.classes.find((c) => c.lessons) ?? s.classes[0];
          return (
            <li key={s.slug}>
              <Link href={courseHref(area, s.slug, cls.number)} className={cn(cardClass, rowLinkClass, "flex h-full flex-col overflow-hidden p-0")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already small and sized for these cards */}
                <img src={`/syllabus/${s.slug}.webp`} alt="" width={720} height={360} className="aspect-2/1 w-full object-cover" />
                <span className="space-y-1 p-3 sm:p-5">
                  <span className="block font-display leading-snug font-semibold sm:text-lg">{s.name}</span>
                  <span className="block text-sm text-muted-foreground">{s.language === null ? "Choose your language" : <>{s.language && `${s.language.name}, `}{cls.name}, {plural(cls.lessons, "lesson")}</>}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
