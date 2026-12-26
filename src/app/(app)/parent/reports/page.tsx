"use client";

import { FileText, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { Async, Empty, PageHeader, cardClass } from "@/components/app/page";
import { NoChildren } from "@/components/app/parent/link-child";
import { Avatar } from "@/components/app/picture";
import { firstName } from "@/components/app/stats";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { plural, shortDate } from "@/lib/app/format";
import type { Report } from "@/lib/app/parent";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export default function ReportsPage() {
  const { user } = useAuth();
  const reports = useApi<Report[]>("/parent/reports");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  if (!user) return null;
  const children = user.studentLinks?.map((l) => l.student) ?? [];

  const create = async (id: string, name: string) => {
    setBusy(id);
    setNotice(null);
    try {
      await api(`/parent/reports/generate/${id}`, { method: "POST" });
      reports.reload();
      setNotice({ tone: "success", text: `${name}'s report is ready.` });
    } catch (e) {
      setNotice({ tone: "error", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Weekly reports">A summary of the last 7 days. One is made every Sunday while Weekly Reports is on in your profile, or make one now.</PageHeader>
      {children.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {children.map((c) => {
            const name = firstName(c.name) || "Your child";
            return (
              <Button key={c.id} className="h-11 rounded-xl px-5 font-semibold" disabled={!!busy} onClick={() => void create(c.id, name)}>
                {busy === c.id && <LoaderCircle className="animate-spin" aria-hidden />}
                {children.length > 1 ? `Make ${name}'s report` : "Make a report"}
              </Button>
            );
          })}
        </div>
      )}
      <div aria-live="polite">{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>
      <Async of={reports}>
        {(all) =>
          all.length ? (
            <ul className="space-y-4">
              {all.map((r) => <li key={r.id}><ReportCard r={r} /></li>)}
            </ul>
          ) : children.length ? (
            <Empty icon={FileText} title="No reports yet">Make one above to see how the last 7 days went.</Empty>
          ) : (
            <NoChildren />
          )
        }
      </Async>
    </div>
  );
}

function ReportCard({ r }: { r: Report }) {
  const { metrics: m } = r;
  const name = firstName(r.student.name) || "Your child";
  const trend = parseInt(m?.trend ?? "", 10) || 0;
  const advice = r.content.split("Recommendation: ")[1];
  return (
    <article className={cn(cardClass, "space-y-5")}>
      <header className="flex items-center gap-4">
        <Avatar name={r.student.name} src={r.student.avatarUrl} className="size-11 text-lg" />
        <div>
          <h2 className="font-display text-lg font-semibold">{r.student.name ?? "Your child"}</h2>
          <p className="text-sm text-muted-foreground">{m ? `${m.weekStart} to ${m.weekEnd}` : shortDate(r.createdAt)}</p>
        </div>
      </header>
      {m ? (
        <>
          {m.totalTests > 0 && m.waiting === m.totalTests ? (
            <p>{name} took {plural(m.totalTests, "test")}, still being marked.</p>
          ) : m.totalTests > 0 ? (
            <p>
              {name} averaged <span className="font-display text-xl font-semibold">{m.avgScore}%</span> over {plural(m.totalTests - (m.waiting ?? 0), "test")}
              {trend === 0 ? ", the same as usual." : `, ${plural(Math.abs(trend), "point")} ${trend > 0 ? "above" : "below"} their usual average.`}
              {!!m.waiting && ` Another ${m.waiting} ${m.waiting === 1 ? "is" : "are"} still being marked.`}
            </p>
          ) : (
            <p>{name} took no tests this week.</p>
          )}
          {m.strongSubject && (
            <dl className="grid gap-4 border-t pt-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Strongest subject lately</dt>
                <dd className="font-medium">{m.strongSubject}</dd>
              </div>
              {m.weakSubject && m.weakSubject !== m.strongSubject && (
                <div>
                  <dt className="text-sm text-muted-foreground">Needs work</dt>
                  <dd className="font-medium">{m.weakSubject}</dd>
                </div>
              )}
            </dl>
          )}
          {advice && <p className="border-l-4 border-primary pl-4">{advice}</p>}
        </>
      ) : (
        <p className="whitespace-pre-line">{r.content}</p>
      )}
    </article>
  );
}
