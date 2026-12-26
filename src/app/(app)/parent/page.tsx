"use client";

import { ArrowRight, ChevronRight, Mail, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/app/auth-provider";
import { Async, Meter, PageHeader, Section, cardClass, rowLinkClass } from "@/components/app/page";
import { LinkChildButton, NoChildren } from "@/components/app/parent/link-child";
import { Avatar } from "@/components/app/picture";
import { ResultRows } from "@/components/app/result-rows";
import { Stats, firstName } from "@/components/app/stats";
import { ago, plural } from "@/lib/app/format";
import { type Dashboard, type DashboardChild, type Inbox, childHref, classAndSchool } from "@/lib/app/parent";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function ParentHome() {
  const { user } = useAuth();
  const dashboard = useApi<Dashboard>("/auth/parent/dashboard");
  const inbox = useApi<Inbox["data"], Inbox>("/parent/messages");
  if (!user) return null;
  const unread = inbox.body?.unreadCount ?? 0;
  const linked = !!dashboard.data?.children.length;

  return (
    <div className="space-y-9">
      <PageHeader title={`Hello, ${firstName(user.name)}`} action={linked && <LinkChildButton onLinked={dashboard.reload} />}>
        {linked && "Here's how practice is going at home."}
      </PageHeader>

      {unread > 0 && (
        <Link
          href="/parent/messages"
          className={cn(rowLinkClass, "flex items-center justify-between gap-4 rounded-2xl bg-primary p-5 text-primary-foreground hover:bg-primary/85")}
        >
          <span className="flex items-center gap-3 font-display text-lg font-semibold">
            <Mail className="size-5 shrink-0" aria-hidden />
            {plural(unread, "new message")} from {unread === 1 ? "a teacher" : "teachers"}
          </span>
          <span className="flex shrink-0 items-center gap-1 font-semibold">Read <ChevronRight className="size-5" aria-hidden /></span>
        </Link>
      )}

      <Async of={dashboard}>
        {({ children, recentActivity, overview: o }) =>
          children.length ? (
            <>
              {children.length > 1 && o.totalTests > 0 && (
                <Section title="All together">
                  <Stats
                    items={[
                      { label: "Average score", value: `${o.avgScore}%` },
                      { label: "Tests taken", value: String(o.totalTests) },
                      { label: "Strongest subject", value: o.strongSubjects[0] ?? "None at 70% yet" },
                      { label: "Needs work", value: o.weakSubjects[0] ?? "Nothing below 60%" },
                    ]}
                  />
                </Section>
              )}
              <Section title={children.length === 1 ? "Your child" : "Your children"}>
                <ul className={cn("grid gap-4", children.length > 1 && "lg:grid-cols-2")}>
                  {children.map((c) => (
                    <li key={c.id}>
                      <ChildCard c={c} subjects={children.length === 1 ? { strong: o.strongSubjects[0], weak: o.weakSubjects[0] } : undefined} />
                    </li>
                  ))}
                </ul>
              </Section>
              {recentActivity.length > 0 && (
                <Section title="Latest tests">
                  <ResultRows
                    rows={recentActivity.slice(0, 6).map((a) => ({
                      key: a.submissionId,
                      href: `/parent/insights/results/${a.submissionId}`,
                      title: a.testTitle,
                      detail: [children.length > 1 && firstName(a.childName), a.subject, ago(a.createdAt)].filter(Boolean).join(", "),
                      score: a.percentage,
                      note: a.status === "PENDING_REVIEW" ? "Being marked" : null,
                    }))}
                  />
                </Section>
              )}
            </>
          ) : (
            <NoChildren onLinked={dashboard.reload} />
          )
        }
      </Async>
    </div>
  );
}

function ChildCard({ c, subjects }: { c: DashboardChild; subjects?: { strong?: string; weak?: string } }) {
  const name = c.name ?? "Your child";
  return (
    <Link href={childHref(c.id)} className={cn(cardClass, rowLinkClass, "flex h-full flex-col gap-5")}>
      <span className="flex items-center gap-4">
        <Avatar name={name} src={c.avatarUrl} className="size-12 text-xl" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-xl font-semibold">{name}</span>
          <span className="block text-sm text-muted-foreground">{classAndSchool(c)}</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </span>
      {c.totalTests > 0 ? (
        <span className="block space-y-3">
          <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span>
              <span className="font-display text-4xl font-bold tabular-nums">{c.avgScore}%</span>{" "}
              <span className="text-muted-foreground">average</span>
            </span>
            <span className="text-sm text-muted-foreground">
              {plural(c.totalTests, "test")}
            </span>
          </span>
          <Meter value={c.avgScore} label={`${name}: average score`} />
          {subjects?.strong && <span className="block text-sm">Strongest in {subjects.strong}</span>}
          {subjects?.weak && <span className="block text-sm">Needs work in {subjects.weak}</span>}
          {c.status === "improving" && (
            <span className="flex items-center gap-2 text-sm font-medium"><TrendingUp className="size-4 text-success" aria-hidden /> Scores went up over the last 3 tests</span>
          )}
          {c.status === "attention" && (
            <span className="flex items-center gap-2 text-sm font-medium"><TrendingDown className="size-4 text-destructive" aria-hidden /> Scores went down over the last 3 tests</span>
          )}
        </span>
      ) : (
        <span className="text-muted-foreground">No tests taken yet. Scores show up here after the first one.</span>
      )}
    </Link>
  );
}
