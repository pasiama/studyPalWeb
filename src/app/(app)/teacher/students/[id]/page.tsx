"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SelectField, TextArea } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Meter, PageHeader, Section, cardClass, selectClass } from "@/components/app/page";
import { ALL_TIME, KeepAsync, PeriodSelect } from "@/components/app/period";
import { Avatar } from "@/components/app/picture";
import { ResultRows } from "@/components/app/result-rows";
import { ShowMore } from "@/components/app/show-more";
import { ScoreTrend } from "@/components/app/score-trend";
import { Stats, firstName } from "@/components/app/stats";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { clockTime, plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

type Person = { id: string; name: string | null };
type Topic = { name: string; subject: string; mastery: number; total: number };
type Student = {
  profile: Person & { school: string | null; level: string | null; class: string | null; avatarUrl: string | null; parents: Person[] };
  stats: { avgScore: number; totalTests: number; learningStatus: string };
  years: number[];
  subjectBreakdown: { name: string; avg: number; tests: number }[];
  weakTopics: Topic[];
  strongTopics: Topic[];
  aiInsights: { id: string; text: string }[];
  recentSubmissions: { id: string; title: string; subject: string; score: number | null; grade: string; completedAt: string; status: string }[];
  linkedClassrooms: { classroomId: string; name: string; testsCompleted: number; avgScore: number }[];
};

const TREND: Record<string, string> = { IMPROVING: "Going up", NEEDS_ATTENTION: "Needs attention", HIGHLY_ACTIVE: "Steady, very active", STEADY: "Steady" };

export default function StudentPage() {
  const { id } = useParams<{ id: string }>();
  const classId = useSearchParams().get("class");
  const [period, setPeriod] = useState(ALL_TIME);
  const student = useApi<Student>(`/analytics/student/${id}?${period}`);
  const [writing, setWriting] = useState(false);
  const [sent, setSent] = useState("");
  return (
    <KeepAsync of={student} rows={5} notFound="This student isn't in your classes or linked to you.">
      {({ profile: p, stats, years, subjectBreakdown, weakTopics, strongTopics, aiInsights, recentSubmissions, linkedClassrooms }) => {
        const name = firstName(p.name) || "This student";
        const marked = recentSubmissions.filter((s) => s.score !== null && s.status !== "PENDING_REVIEW");
        return (
          <div className="space-y-8">
            <PageHeader
              title={p.name ?? "Student"}
              back={classId ? { href: `/teacher/classrooms/${classId}?tab=students`, label: "Class" } : { href: "/teacher", label: "Home" }}
              action={p.parents.length > 0 && <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setWriting(true)}>Message a parent</Button>}
            >
              <span className="flex items-center gap-3">
                <Avatar name={p.name} src={p.avatarUrl} className="size-10" />
                {[p.class ?? p.level, p.school].filter(Boolean).join(", ") || "Class not set"}
              </span>
            </PageHeader>
            {sent && <Notice tone="success">{sent}</Notice>}
            <PeriodSelect years={years} value={period} onChange={setPeriod} />
            {stats.totalTests === 0 ? (
              <p className={cardClass}>
                {recentSubmissions.length
                  ? `${name}'s papers from this time are still being marked.`
                  : years.length
                    ? `${name} took no tests in this time. Choose All time to see earlier ones.`
                    : `${name} hasn't taken a test yet. Scores and topics show up here after the first one.`}
              </p>
            ) : (
              <>
                <Stats
                  items={[
                    { label: "Average score", value: `${Math.round(stats.avgScore)}%` },
                    { label: "Tests counted", value: String(stats.totalTests) },
                    { label: "Lately", value: TREND[stats.learningStatus] ?? "Steady" },
                    { label: "Best subject", value: subjectBreakdown[0]?.name ?? "Not known yet" },
                  ]}
                />
                {marked.length > 1 && (
                  <Section title="Scores over time">
                    <div className={cardClass}>
                      <ScoreTrend tests={marked.toReversed().map((s) => ({ key: s.id, score: s.score!, date: shortDate(s.completedAt), title: s.title }))} />
                    </div>
                  </Section>
                )}
                <div className="grid gap-8 lg:grid-cols-2">
                  <Section title="Subjects">
                    <ul className={cn(cardClass, "space-y-5")}>
                      {subjectBreakdown.map((s) => (
                        <li key={s.name} className="space-y-2">
                          <div className="flex items-baseline justify-between gap-4">
                            <span className="font-medium">{s.name}</span>
                            <span className="text-sm tabular-nums">{Math.round(s.avg)}%, {plural(s.tests, "test")}</span>
                          </div>
                          <Meter value={Math.round(s.avg)} label={`${s.name} average`} />
                        </li>
                      ))}
                    </ul>
                  </Section>
                  <Section title="Topics">
                    <div className={cn(cardClass, "space-y-5")}>
                      <p className="text-sm text-muted-foreground">Counted over every test so far.</p>
                      <TopicList title="Needs work" topics={weakTopics} none="No weak topics found." />
                      <TopicList title="Strong" topics={strongTopics} none="None yet." />
                    </div>
                  </Section>
                </div>
                {aiInsights.length > 0 && (
                  <Section title="Suggestions">
                    <ul className={cn(cardClass, "list-disc space-y-2 pl-9")}>
                      {aiInsights.map((i) => <li key={i.id}>{i.text}</li>)}
                    </ul>
                  </Section>
                )}
              </>
            )}
            {recentSubmissions.length > 0 && (
              <Section title="Tests">
                <ResultRows
                  rows={recentSubmissions.map((s) => ({
                    key: s.id,
                    href: `/teacher/results/${s.id}`,
                    title: s.title,
                    detail: `${s.subject}, ${shortDate(s.completedAt)}`,
                    score: s.score ?? 0,
                    note: s.status === "PENDING_REVIEW" ? "Being marked" : null,
                  }))}
                />
              </Section>
            )}
            {linkedClassrooms.length > 0 && <InClass studentId={p.id} classes={linkedClassrooms} first={classId} period={period} />}
            {linkedClassrooms.length > 0 && (
              <Section title={`Your classes with ${name}`}>
                <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                  {linkedClassrooms.map((c) => (
                    <li key={c.classroomId} className="flex items-center justify-between gap-4 p-4 sm:px-5">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-sm text-muted-foreground">{c.testsCompleted ? `${plural(c.testsCompleted, "quiz", "quizzes")} taken, average ${c.avgScore}%` : "No quizzes taken"}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <Modal open={writing} onClose={() => setWriting(false)} title="Message a parent" description={`About ${p.name ?? "this student"}. They'll find it under Messages.`}>
              <ParentForm student={p} onDone={(to) => { setWriting(false); setSent(`Message sent to ${to}.`); }} />
            </Modal>
          </div>
        );
      }}
    </KeepAsync>
  );
}

type Activity = {
  metrics: { timeSpentMinutes: number; messagesSent: number; resourcesViewed: number };
  timeline: { id: string; eventType: string; timestamp: string }[];
  submissions: unknown[];
};
const EVENTS: Record<string, string> = {
  class_joined: "Opened the class",
  class_left: "Left the class",
  assignment_opened: "Opened a quiz",
  assignment_submitted: "Handed in a quiz",
  quiz_started: "Started a quiz",
  quiz_completed: "Finished a quiz",
  message_sent: "Wrote in a discussion",
  resource_viewed: "Opened a material",
};

/** What the student did inside one class, beyond their scores. */
function InClass({ studentId, classes, first, period }: { studentId: string; classes: Student["linkedClassrooms"]; first: string | null; period: string }) {
  const [chosen, setChosen] = useState(classes.some((c) => c.classroomId === first) ? first! : classes[0].classroomId);
  const activity = useApi<Activity>(`/classrooms/${chosen}/activity/student/${studentId}?${period}`);
  return (
    <Section title="Activity in class">
      {classes.length > 1 && (
        <select aria-label="Class" className={selectClass} value={chosen} onChange={(e) => setChosen(e.target.value)}>
          {classes.map((c) => <option key={c.classroomId} value={c.classroomId}>{c.name}</option>)}
        </select>
      )}
      <KeepAsync of={activity} rows={2}>
        {({ metrics: m, timeline, submissions }) => (
          <div className="space-y-4">
            <Stats
              items={[
                { label: "Time in class", value: plural(m.timeSpentMinutes, "minute") },
                { label: "Papers handed in", value: String(submissions.length) },
                { label: "Messages", value: String(m.messagesSent) },
                { label: "Materials opened", value: String(m.resourcesViewed) },
              ]}
            />
            {timeline.length > 0 && (
              <ShowMore items={timeline} step={8} noun="entries">
                {(shown) => (
                  <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                    {shown.map((e) => (
                      <li key={e.id} className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5">
                        <span>{EVENTS[e.eventType] ?? "Used the class"}</span>
                        <span className="shrink-0 text-sm text-muted-foreground">{shortDate(e.timestamp)}, {clockTime(e.timestamp)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </ShowMore>
            )}
          </div>
        )}
      </KeepAsync>
    </Section>
  );
}

function TopicList({ title, topics, none }: { title: string; topics: Topic[]; none: string }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      {topics.length ? (
        <ul className="space-y-1.5">
          {topics.map((t) => (
            <li key={`${t.subject}-${t.name}`} className="flex justify-between gap-4">
              <span className="min-w-0">{t.name} <span className="text-sm text-muted-foreground">{t.subject}</span></span>
              <span className="shrink-0 text-sm tabular-nums">{Math.round(t.mastery)}% correct</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{none}</p>
      )}
    </div>
  );
}

/** The same names parents see as labels on their messages. */
const TYPES = [
  { value: "GENERAL", label: "General" },
  { value: "PROGRESS_UPDATE", label: "Progress" },
  { value: "PERFORMANCE_ALERT", label: "Concern" },
  { value: "HOMEWORK_REMINDER", label: "Homework" },
  { value: "CLASS_ANNOUNCEMENT", label: "Announcement" },
];

function ParentForm({ student, onDone }: { student: Student["profile"]; onDone: (name: string) => void }) {
  const [parentId, setParent] = useState(student.parents[0].id);
  const [messageType, setType] = useState("GENERAL");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const { pending, error, send } = useSend();
  return (
    <form
      className="space-y-5"
      onSubmit={send(
        () => api("/teacher/parent-message", { method: "POST", body: { parentId, studentId: student.id, messageType, subject: subject.trim() || undefined, message: message.trim() } }),
        () => onDone(student.parents.find((p) => p.id === parentId)?.name ?? "the parent"),
      )}
    >
      {student.parents.length > 1 && (
        <SelectField label="To" options={student.parents.map((p) => ({ value: p.id, label: p.name ?? "Parent" }))} value={parentId} onChange={(e) => setParent(e.target.value)} />
      )}
      <SelectField label="What it's about" options={TYPES} value={messageType} onChange={(e) => setType(e.target.value)} />
      <TextField label="Subject (optional)" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <TextArea label="Message" required rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!message.trim()}>Send to {student.parents.find((p) => p.id === parentId)?.name ?? "parent"}</SubmitButton>
    </form>
  );
}
