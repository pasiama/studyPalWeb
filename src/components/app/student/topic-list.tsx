import Link from "next/link";
import { lessonHref, percent } from "@/lib/app/format";
import type { TopicStat } from "@/lib/app/student";

/** Topics with how often they were answered correctly, each leading to its lesson. */
export function TopicList({ topics, showSubject }: { topics: TopicStat[]; showSubject?: boolean }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {topics.map((t) => {
        const total = t.correctCount + t.wrongCount;
        return (
          <li key={`${t.subject}-${t.topicName}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4 sm:px-5">
            <span className="min-w-0">
              <span className="block font-medium">{t.topicName}</span>
              <span className="text-sm text-muted-foreground">
                {showSubject && `${t.subject}, `}
                {t.correctCount} of {total} correct ({percent(t.correctCount, total)}%)
              </span>
            </span>
            <Link
              href={lessonHref(t.subject, t.topicName, t.level)}
              className="rounded-sm py-1 text-sm font-semibold text-brand-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Study ${t.topicName}`}
            >
              Study this
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
