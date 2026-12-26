"use client";

import { FileText, Headphones, Link2, Video } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Confirm } from "@/components/app/confirm";
import { Async, PageHeader, Section, rowLinkClass } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import type { Lesson } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

const KINDS = { PDF: [FileText, "PDF"], AUDIO: [Headphones, "Audio"], VIDEO: [Video, "Video"], LINK: [Link2, "Link"] } as const;

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const lesson = useApi<Lesson>(`/lessons/${id}`);
  const [deleting, setDeleting] = useState(false);
  return (
    <Async of={lesson} notFound="We couldn't find this lesson.">
      {(l) => (
        <div className="max-w-3xl space-y-8">
          <PageHeader
            title={l.title}
            back={{ href: "/teacher/lessons", label: "All lessons" }}
            action={<Button variant="ghost" className="h-11 rounded-xl px-4" onClick={() => setDeleting(true)}>Delete</Button>}
          >
            {l.subject}, {l.topic}, {l.level}. {l.classroom ? `For ${l.classroom.name}.` : "Not in a class."}
          </PageHeader>
          <RichText text={l.description} />
          <Section title="Files and links">
            {l.attachments.length ? (
              <ul className="space-y-3">
                {l.attachments.map((a) => {
                  const [Icon, kind] = KINDS[a.type as keyof typeof KINDS] ?? KINDS.LINK;
                  return (
                    <li key={a.id}>
                      <a href={a.url} target="_blank" rel="noreferrer" className={cn(rowLinkClass, "flex items-center gap-4 rounded-2xl border bg-card p-4")}>
                        <Icon className="size-5 shrink-0 text-brand-ink" aria-hidden />
                        <span className="min-w-0 flex-1 truncate font-medium">{a.title || a.url}</span>
                        <span className="shrink-0 text-sm text-muted-foreground">{kind}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground">Nothing attached.</p>
            )}
          </Section>
          <Confirm
            open={deleting}
            onClose={() => setDeleting(false)}
            title="Delete this lesson?"
            description="Its files go too. This can't be undone."
            action="Delete lesson"
            run={() => api(`/lessons/${id}`, { method: "DELETE" })}
            onDone={() => router.replace("/teacher/lessons")}
          />
        </div>
      )}
    </Async>
  );
}
