"use client";

import { Bell } from "lucide-react";
import { Async, Empty } from "@/components/app/page";
import { ago } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";

type Notification = { id: string; title: string; message: string; createdAt: string };

/** The latest 20 notifications for whoever is signed in. */
export function Notifications() {
  const list = useApi<Notification[]>("/comm/notifications");
  return (
    <Async of={list}>
      {(all) =>
        all.length ? (
          <ul className="max-w-3xl divide-y overflow-hidden rounded-2xl border bg-card">
            {all.map((n) => (
              <li key={n.id} className="space-y-1 p-4 sm:px-5">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-medium">{n.title}</p>
                  <p className="shrink-0 text-sm text-muted-foreground">{ago(n.createdAt)}</p>
                </div>
                <p className="text-sm break-words">{n.message}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={Bell} title="No notifications yet" />
        )
      }
    </Async>
  );
}
