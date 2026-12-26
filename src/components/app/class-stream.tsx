"use client";

import { Lock, Megaphone } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { Async, Empty, cardClass } from "@/components/app/page";
import { Avatar } from "@/components/app/picture";
import { type Reaction, Reactions } from "@/components/app/reactions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, errorMessage } from "@/lib/app/client";
import { ago } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { useSocket } from "@/lib/app/use-socket";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  type: string;
  classroomId: string;
  visibility: string;
  actorName: string;
  actorRole: string;
  content: string;
  createdAt: string;
  reactions: Reaction[];
  replies?: Item[];
};
const EMOJI = ["👍", "❤️", "😮", "🔥", "🎉", "✅"];

/** Posts in a class, newest first. `teacher` adds what only the teacher sees, and `children` go above the list. */
export function ClassStream({ classId, teacher, children }: { classId: string; teacher?: boolean; children?: (reload: () => void) => React.ReactNode }) {
  const stream = useApi<Item[]>(`/stream/classrooms/${classId}/${teacher ? "teacher" : "student"}`);
  const [error, setError] = useState("");

  useSocket(
    classId,
    (s) => s.emit("join-classroom", { classroomId: classId }),
    {
      "stream-item": (item: Item) => {
        if (item.classroomId === classId) stream.reload();
      },
    },
    (s) => s.emit("leave-classroom", { classroomId: classId }),
  );

  const react = async (item: Item, emoji: string, mine: boolean) => {
    setError("");
    try {
      await api(`/stream/react/${item.id}`, { method: mine ? "DELETE" : "POST", body: { emoji } });
      stream.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      {children?.(stream.reload)}
      {error && <Notice>{error}</Notice>}
      <Async of={stream}>
        {(items) =>
          items.length ? (
            <ul className="space-y-4">
              {items.map((item) =>
                item.visibility === "ALL_STUDENTS" ? <Post key={item.id} item={item} classId={classId} onReact={react} onReplied={stream.reload} /> : <PrivateItem key={item.id} item={item} />,
              )}
            </ul>
          ) : (
            <Empty icon={Megaphone} title="Nothing posted yet">{teacher ? "Your announcements and students' replies will show up here." : "Announcements from your teacher will show up here."}</Empty>
          )
        }
      </Async>
    </div>
  );
}

function Byline({ item }: { item: Item }) {
  return (
    <p className="text-sm">
      <span className="font-semibold">{item.actorName}</span>
      <span className="text-muted-foreground">{item.actorRole === "teacher" ? ", teacher" : ""}, {ago(item.createdAt)}</span>
    </p>
  );
}

/** Something only the teacher sees. Students couldn't see a reply, so there's nowhere to write one. */
function PrivateItem({ item }: { item: Item }) {
  return (
    <li className="space-y-1 rounded-2xl border border-dashed p-5">
      <Byline item={item} />
      <p className="break-words whitespace-pre-line">{item.content}</p>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Lock className="size-3.5" aria-hidden /> {item.type === "ANNOUNCEMENT" ? "Sent to some students only" : "Only you can see this"}
      </p>
    </li>
  );
}

function Post({
  item,
  classId,
  onReact,
  onReplied,
}: {
  item: Item;
  classId: string;
  onReact: (item: Item, emoji: string, mine: boolean) => void;
  onReplied: () => void;
}) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  return (
    <li className={cn(cardClass, "space-y-4")}>
      <div className="flex gap-3">
        <Avatar name={item.actorName} />
        <div className="min-w-0 flex-1 space-y-1">
          <Byline item={item} />
          <p className="break-words whitespace-pre-line">{item.content}</p>
        </div>
      </div>
      <Reactions reactions={item.reactions} choices={EMOJI} userId={user!.id} onToggle={(emoji, mine) => onReact(item, emoji, mine)} />
      {!!item.replies?.length && (
        <ul className="space-y-3 border-l-2 pl-4">
          {item.replies.map((r) => (
            <li key={r.id}>
              <Byline item={r} />
              <p className="break-words whitespace-pre-line">{r.content}</p>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          setSending(true);
          setError("");
          try {
            await api(`/stream/classrooms/${classId}/comment`, { method: "POST", body: { content: text.trim(), replyToId: item.id } });
            setText("");
            onReplied();
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setSending(false);
          }
        }}
      >
        <Input aria-label={`Reply to ${item.actorName}`} placeholder="Write a reply" value={text} onChange={(e) => setText(e.target.value)} className="h-10 rounded-full bg-background px-4 text-base" />
        <Button type="submit" variant="outline" disabled={sending || !text.trim()} className="h-10 rounded-full px-4">Reply</Button>
      </form>
      {error && <Notice>{error}</Notice>}
    </li>
  );
}
