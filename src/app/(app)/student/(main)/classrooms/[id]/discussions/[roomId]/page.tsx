"use client";

import { FileText, Reply, SendHorizontal, X } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { Async, PageHeader } from "@/components/app/page";
import { type Reaction, Reactions } from "@/components/app/reactions";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { clockTime, plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { useSocket } from "@/lib/app/use-socket";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  type: string;
  fileUrl: string | null;
  fileName: string | null;
  replyTo: { id: string; content: string; senderName: string } | null;
  reactions: Reaction[];
  createdAt: string;
};
type Room = { id: string; title: string; description: string | null; status: string; allowReactions: boolean };

const EMOJI = ["👍", "❤️", "😂", "😮", "😢", "🔥"];
const PAGE = 40;

export default function DiscussionPage() {
  const { id, roomId } = useParams<{ id: string; roomId: string }>();
  const room = useApi<Room>(`/discussions/rooms/${roomId}`);
  return (
    <Async of={room} notFound="This discussion isn't open to you.">
      {(r) => <Chat classId={id} room={r} />}
    </Async>
  );
}

function Chat({ classId, room }: { classId: string; room: Room }) {
  const { user } = useAuth();
  const me = user!.id;
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [online, setOnline] = useState(0);
  const [muted, setMuted] = useState(false);
  const [typing, setTyping] = useState<Record<string, string>>({});
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [problem, setProblem] = useState("");
  const lastSent = useRef("");
  const stopTyping = useRef<ReturnType<typeof setTimeout> | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const stick = useRef(true);

  const load = async (before?: string) => {
    try {
      const query = before ? `&cursor=${encodeURIComponent(before)}` : "";
      const { data } = await api<{ data: Message[] }>(`/discussions/rooms/${room.id}/messages?limit=${PAGE}${query}`);
      if (before) stick.current = false;
      setHasOlder(data.length === PAGE);
      setMessages((current) => (before ? [...data, ...(current ?? [])] : data));
    } catch (e) {
      setProblem(errorMessage(e));
      setMessages((current) => current ?? []);
    }
  };

  const { connected, emit } = useSocket(
    room.id,
    (s) => {
      s.emit("join-room", { roomId: room.id });
      // Also catches up on anything missed while disconnected.
      void load();
    },
    {
      "room-joined": (p: { isMuted: boolean; onlineUsers: unknown[] }) => {
        setMuted(p.isMuted);
        setOnline(p.onlineUsers.length);
      },
      "online-updated": (p: { onlineUsers: unknown[] }) => setOnline(p.onlineUsers.length),
      "new-message": (m: Message) => {
        if (m.senderId === me) stick.current = true;
        setMessages((all) => [...(all ?? []).filter((x) => x.id !== m.id), m]);
      },
      "reactions-updated": (p: { messageId: string; reactions: Reaction[] }) => {
        stick.current = false;
        setMessages((all) => all?.map((m) => (m.id === p.messageId ? { ...m, reactions: p.reactions } : m)) ?? null);
      },
      "user-typing": (p: { userId: string; name: string }) => setTyping((t) => ({ ...t, [p.userId]: p.name })),
      "user-stopped-typing": (p: { userId: string }) =>
        setTyping((t) => Object.fromEntries(Object.entries(t).filter(([id]) => id !== p.userId))),
      "message-flagged": (p: { message: string }) => {
        setProblem(p.message);
        setText((t) => t || lastSent.current);
      },
      error: (p: { message: string }) => setProblem(p.message),
    },
    (s) => s.emit("leave-room", { roomId: room.id }),
  );

  // Follow new messages, unless the reader has scrolled up.
  useEffect(() => {
    if (stick.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  const send = () => {
    const content = text.trim();
    if (!content || !connected || muted) return;
    lastSent.current = content;
    setProblem("");
    emit("send-message", { roomId: room.id, content, type: "TEXT", replyToId: replyTo?.id ?? null });
    emit("stop-typing", { roomId: room.id });
    setText("");
    setReplyTo(null);
  };
  const typers = Object.values(typing);

  return (
    <div className="flex h-[calc(100dvh-13rem)] min-h-96 flex-col gap-4 lg:h-[calc(100dvh-8rem)]">
      <PageHeader title={room.title} back={{ href: `/student/classrooms/${classId}?tab=discussions`, label: "Discussions" }}>
        <p role="status">{connected ? `${plural(online, "person", "people")} here now` : "Connecting"}</p>
      </PageHeader>

      <ol
        ref={list}
        tabIndex={0}
        aria-label="Messages"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 space-y-3 overflow-y-auto rounded-2xl border bg-card p-4 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {hasOlder && messages && (
          <li className="text-center">
            <Button variant="ghost" className="h-9" onClick={() => void load(messages[0].createdAt)}>Show earlier messages</Button>
          </li>
        )}
        {messages?.length === 0 && <li className="py-10 text-center text-muted-foreground">No messages yet. Start the conversation.</li>}
        {messages?.map((m, i) => {
          const mine = m.senderId === me;
          const newDay = i === 0 || new Date(messages[i - 1].createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          return (
            <li key={m.id}>
              {newDay && <p className="py-2 text-center text-sm text-muted-foreground">{shortDate(m.createdAt)}</p>}
              <div className={cn("flex max-w-[85%] flex-col gap-1.5", mine && "ml-auto items-end")}>
                <div className={cn("rounded-2xl px-4 py-2.5", mine ? "bg-primary text-primary-foreground" : "border bg-background")}>
                  {!mine && <p className="text-sm font-semibold">{m.senderName}{m.senderRole === "teacher" && ", teacher"}</p>}
                  {m.replyTo && (
                    <p className="my-1 truncate border-l-2 border-current/40 pl-2 text-sm">
                      {m.replyTo.senderName}: {m.replyTo.content}
                    </p>
                  )}
                  <p className="break-words whitespace-pre-line">{m.content}</p>
                  {m.fileUrl && (
                    <a href={m.fileUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1.5 text-sm font-medium underline">
                      <FileText className="size-4 shrink-0" aria-hidden /> {m.fileName ?? "Open file"}
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">{clockTime(m.createdAt)}</span>
                  <Reactions
                    reactions={m.reactions}
                    choices={EMOJI}
                    userId={me}
                    disabled={!connected || !room.allowReactions}
                    onToggle={(emoji, has) => emit(has ? "remove-reaction" : "add-reaction", { roomId: room.id, messageId: m.id, emoji })}
                  />
                  <Button variant="ghost" size="icon" aria-label={`Reply to ${mine ? "yourself" : m.senderName}`} onClick={() => setReplyTo(m)}>
                    <Reply aria-hidden />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {problem && <Notice>{problem}</Notice>}
      <div className="space-y-2">
        {typers.length > 0 && <p className="text-sm text-muted-foreground">{typers.join(", ")} {typers.length === 1 ? "is" : "are"} typing</p>}
        {replyTo && (
          <p className="flex items-center gap-2 rounded-xl bg-muted px-3 py-1.5 text-sm">
            <span className="min-w-0 flex-1 truncate">Replying to {replyTo.senderName}: {replyTo.content}</span>
            <Button variant="ghost" size="icon-sm" aria-label="Cancel reply" onClick={() => setReplyTo(null)}><X aria-hidden /></Button>
          </p>
        )}
        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea
            aria-label="Message"
            rows={1}
            maxLength={1000}
            disabled={muted}
            placeholder={muted ? "Your teacher has muted you here" : "Write a message"}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              emit("typing", { roomId: room.id });
              if (stopTyping.current) clearTimeout(stopTyping.current);
              stopTyping.current = setTimeout(() => emit("stop-typing", { roomId: room.id }), 1500);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            className="field-sizing-content max-h-32 min-h-11 w-full resize-none rounded-3xl border border-input bg-background px-4 py-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
          />
          <Button type="submit" aria-label="Send" disabled={!text.trim() || !connected || muted} className="size-11 rounded-full"><SendHorizontal aria-hidden /></Button>
        </form>
      </div>
    </div>
  );
}
