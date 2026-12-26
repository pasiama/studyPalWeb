"use client";

import { ChevronDown, Mail } from "lucide-react";
import { useState } from "react";
import { Choices, Notice } from "@/components/app/form";
import { Async, Empty, PageHeader } from "@/components/app/page";
import { Avatar } from "@/components/app/picture";
import { firstName } from "@/components/app/stats";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { ago, clockTime, shortDate } from "@/lib/app/format";
import type { Inbox, ParentMessage } from "@/lib/app/parent";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const TYPES: Record<string, string> = {
  PERFORMANCE_ALERT: "Concern",
  PROGRESS_UPDATE: "Progress",
  CLASS_ANNOUNCEMENT: "Announcement",
  HOMEWORK_REMINDER: "Homework",
  GENERAL: "General",
};
const typeOf = (m: ParentMessage) => TYPES[m.messageType] ?? "General";

export default function MessagesPage() {
  const inbox = useApi<Inbox["data"], Inbox>("/parent/messages");
  const [filter, setFilter] = useState("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState("");
  const unread = inbox.body?.unreadCount ?? 0;

  const toggle = async (m: ParentMessage) => {
    setOpenId(openId === m.id ? null : m.id);
    if (m.isRead) return;
    // If this fails the message just stays new, so there's nothing to report.
    await api(`/parent/messages/${m.id}/read`, { method: "PATCH" }).then(inbox.reload, () => {});
  };
  const markAll = async () => {
    setMarking(true);
    setError("");
    try {
      await api("/parent/messages/read-all", { method: "PATCH" });
      inbox.reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        action={unread > 0 && <Button variant="outline" className="h-11 rounded-xl px-4" disabled={marking} onClick={() => void markAll()}>Mark all as read</Button>}
      >
        From your children&apos;s teachers.
      </PageHeader>
      {error && <Notice>{error}</Notice>}
      <Async of={inbox}>
        {(all) => {
          if (!all.length) return <Empty icon={Mail} title="No messages yet">When a teacher writes to you about your child, you&apos;ll find it here.</Empty>;
          const options = ["All", "Unread", ...new Set(all.map(typeOf))];
          // An open message stays listed under Unread until it's closed.
          const shown = all.filter((m) => filter === "All" || (filter === "Unread" ? !m.isRead || m.id === openId : typeOf(m) === filter));
          return (
            <div className="space-y-5">
              <Choices label="Show" options={options} value={filter} onToggle={(f) => { setFilter(f); setOpenId(null); }} />
              {shown.length ? (
                <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                  {shown.map((m) => <Message key={m.id} m={m} open={openId === m.id} onToggle={() => void toggle(m)} />)}
                </ul>
              ) : (
                <p className="text-muted-foreground">{filter === "Unread" ? "You've read everything." : "No messages here."}</p>
              )}
            </div>
          );
        }}
      </Async>
    </div>
  );
}

function Message({ m, open, onToggle }: { m: ParentMessage; open: boolean; onToggle: () => void }) {
  const from = m.teacher.name ?? "A teacher";
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-start gap-4 p-4 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5"
      >
        <Avatar name={from} src={m.teacher.avatarUrl} className="size-10" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className={cn(!m.isRead && "font-semibold")}>{from}</span>
            {!m.isRead && <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">New</span>}
          </span>
          <span className="block text-sm text-muted-foreground">
            {typeOf(m)}, about {firstName(m.student.name) || "your child"}, {ago(m.createdAt)}
          </span>
          <span className={cn("mt-1 block", !open && "truncate", !m.isRead && "font-medium")}>{m.subject || (!open && m.message)}</span>
        </span>
        <ChevronDown className={cn("mt-1 size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="space-y-3 px-4 pb-5 sm:pr-14 sm:pl-19">
          <p className="max-w-prose break-words whitespace-pre-line">{m.message}</p>
          <p className="text-sm text-muted-foreground">Sent {shortDate(m.createdAt)} at {clockTime(m.createdAt)}</p>
        </div>
      )}
    </li>
  );
}
