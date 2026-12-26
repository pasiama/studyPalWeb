import Link from "next/link";
import { cardClass, rowLinkClass } from "@/components/app/page";
import { Picture } from "@/components/app/picture";
import { plural } from "@/lib/app/format";
import type { ClassSummary } from "@/lib/app/teacher";
import { cn } from "@/lib/utils";

export function ClassCards({ classes }: { classes: ClassSummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((c) => (
        <li key={c.id}>
          <Link href={`/teacher/classrooms/${c.id}`} className={cn(cardClass, rowLinkClass, "flex h-full flex-col overflow-hidden p-0")}>
            {c.coverImage && <Picture src={c.coverImage} alt="" className="h-28 w-full object-cover" />}
            <span className="block flex-1 space-y-1 p-5">
              <span className="block font-display text-lg font-semibold">{c.name}</span>
              <span className="block text-sm text-muted-foreground">{[c.subject, c.level, c.academicYear].filter(Boolean).join(", ")}</span>
              <span className="block text-sm text-muted-foreground">
                {plural(c.studentCount, "student")}, {c.activeTests ? plural(c.activeTests, "open assignment") : "no open assignments"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
