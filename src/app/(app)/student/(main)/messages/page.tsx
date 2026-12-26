"use client";

import { Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Notifications } from "@/components/app/notifications";
import { Async, Empty, PageHeader, Tabs, cardClass } from "@/components/app/page";
import { api } from "@/lib/app/client";
import { ago } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Message = { id: string; senderName: string; subject: string | null; content: string; fileUrl: string | null; fileName: string | null; createdAt: string; isRead: boolean };

export default function MessagesPage() {
  const alerts = useSearchParams().get("tab") === "notifications";
  const inbox = useApi<Message[]>("/stream/messages/inbox");
  const unread = inbox.data?.filter((m) => !m.isRead).length ?? 0;
  return (
    <div className="space-y-6">
      <PageHeader title="Messages">From your teachers.</PageHeader>
      <Tabs label="Message lists" items={[{ label: "Messages", href: "/student/messages", current: !alerts, count: unread }, { label: "Notifications", href: "/student/messages?tab=notifications", current: alerts }]} />
      {alerts ? (
        <Notifications />
      ) : (
        <Async of={inbox}>
          {(all) =>
            all.length ? (
              <ul className="max-w-3xl space-y-3">
                {all.map((m) => (
                  <li key={m.id}>
                    <details
                      className={cn(cardClass, "group")}
                      onToggle={(e) => {
                        // If this fails the message just stays new, so there's nothing to report.
                        if (e.currentTarget.open && !m.isRead) void api(`/stream/messages/${m.id}/read`, { method: "PATCH" }).then(inbox.reload, () => {});
                      }}
                    >
                      <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                        <span className="min-w-0">
                          <span className={cn("block break-words", !m.isRead && "font-semibold")}>{m.subject || m.content.slice(0, 80) || m.fileName || "Message"}</span>
                          <span className="block text-sm text-muted-foreground">{m.senderName}, {ago(m.createdAt)}</span>
                        </span>
                        {!m.isRead && <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-sm font-semibold text-primary-foreground">New</span>}
                      </summary>
                      <div className="mt-4 space-y-3 border-t pt-4">
                        {m.content && <p className="break-words whitespace-pre-line">{m.content}</p>}
                        {m.fileUrl && <a href={m.fileUrl} target="_blank" rel="noreferrer" className="font-medium text-brand-ink underline underline-offset-4">{m.fileName ?? "Open file"}</a>}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Mail} title="No messages yet">When a teacher writes to you, you&apos;ll find it here.</Empty>
            )
          }
        </Async>
      )}
    </div>
  );
}
