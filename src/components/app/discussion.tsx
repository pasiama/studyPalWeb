"use client";

import { FileText, LoaderCircle, Paperclip, Pin, PinOff, Reply, SendHorizontal, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { Confirm } from "@/components/app/confirm";
import { PageHeader } from "@/components/app/page";
import { type Reaction, Reactions } from "@/components/app/reactions";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { clockTime, plural, shortDate } from "@/lib/app/format";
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
  isPinned: boolean;
  createdAt: string;
};
export type Room = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  allowReactions: boolean;
  allowFiles: boolean;
  /** JSON list of student ids when the room isn't for the whole class. */
  participantIds: string | null;
  participants: { userId: string; isMuted: boolean }[];
};

const EMOJI = ["👍", "❤️", "😂", "😮", "😢", "🔥"];
const PAGE = 40;

/** A live discussion. `teacher` adds pinning and removing messages, and lets them write in a closed room. */
export function Discussion({ room, back, teacher, action }: { room: Room; back: { href: string; label: string }; teacher?: boolean; action?: React.ReactNode }) {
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
  const [pinned, setPinned] = useState<Message[]>([]);
  const [removing, setRemoving] = useState<Message | null>(null);
  const [uploading, setUploading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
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

  // Nice to have, so a failure here isn't worth interrupting anyone for.
  const loadPinned = () => api<{ data: Message[] }>(`/discussions/rooms/${room.id}/pinned`).then((r) => setPinned(r.data), () => {});

  const { connected, emit } = useSocket(
    room.id,
    (s) => {
      s.emit("join-room", { roomId: room.id });
      // Also catches up on anything missed while disconnected.
      void load();
      void loadPinned();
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
  const attach = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) return setProblem("Choose a file smaller than 10 MB.");
    setUploading(true);
    setProblem("");
    try {
      const body = new FormData();
      body.append("file", file);
      const { data } = await api<{ data: { fileUrl: string; fileName: string } }>(`/discussions/rooms/${room.id}/files`, { method: "POST", body });
      emit("send-message", { roomId: room.id, content: "", type: "FILE", ...data, replyToId: replyTo?.id ?? null });
      setReplyTo(null);
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };
  const pin = async (m: Message) => {
    setProblem("");
    try {
      await api(`/discussions/messages/${m.id}/pin`, { method: "PATCH" });
      stick.current = false;
      setMessages((all) => all?.map((x) => (x.id === m.id ? { ...x, isPinned: !m.isPinned } : x)) ?? null);
      void loadPinned();
    } catch (e) {
      setProblem(errorMessage(e));
    }
  };
  const typers = Object.values(typing);
  const said = (m: { content: string; fileName?: string | null }) => m.content || m.fileName || "File";

  return (
    <div className="flex h-[calc(100dvh-13rem)] min-h-96 flex-col gap-4 lg:h-[calc(100dvh-8rem)]">
      <PageHeader title={room.title} back={back} action={action}>
        <p role="status">
          {room.status === "ACTIVE" ? "" : room.status === "CLOSED" ? "Closed to students. " : "Archived. "}
          {connected ? `${plural(online, "person", "people")} here now` : "Connecting"}
        </p>
      </PageHeader>

      {pinned.length > 0 && (
        <details className="shrink-0 rounded-2xl border bg-card px-4 py-2.5">
          <summary className="cursor-pointer text-sm font-semibold">{plural(pinned.length, "pinned message")}</summary>
          <ul className="mt-2 max-h-40 space-y-2 overflow-y-auto pb-1 text-sm">
            {pinned.map((m) => <li key={m.id} className="break-words whitespace-pre-line"><span className="font-medium">{m.senderName}:</span> {said(m)}</li>)}
          </ul>
        </details>
      )}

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
                      {m.replyTo.senderName}: {said(m.replyTo)}
                    </p>
                  )}
                  {m.content && <p className="break-words whitespace-pre-line">{m.content}</p>}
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
                  {teacher && (
                    <>
                      <Button variant="ghost" size="icon" aria-label={m.isPinned ? "Unpin message" : "Pin message"} onClick={() => void pin(m)}>
                        {m.isPinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Remove message from ${mine ? "yourself" : m.senderName}`} onClick={() => setRemoving(m)}>
                        <Trash2 aria-hidden />
                      </Button>
                    </>
                  )}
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
            <span className="min-w-0 flex-1 truncate">Replying to {replyTo.senderName}: {said(replyTo)}</span>
            <Button variant="ghost" size="icon-sm" aria-label="Cancel reply" onClick={() => setReplyTo(null)}><X aria-hidden /></Button>
          </p>
        )}
        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
          {room.allowFiles && (
            <>
              <Button type="button" variant="outline" aria-label="Attach a file" disabled={!connected || muted || uploading} className="size-11 rounded-full" onClick={() => picker.current?.click()}>
                {uploading ? <LoaderCircle className="animate-spin" aria-hidden /> : <Paperclip aria-hidden />}
              </Button>
              <input
                ref={picker}
                type="file"
                className="hidden"
                aria-label="File to attach"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void attach(file);
                }}
              />
            </>
          )}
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
      <Confirm
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove this message?"
        description={removing && `${removing.senderName}: ${said(removing)}`}
        action="Remove message"
        run={() => api(`/discussions/messages/${removing!.id}`, { method: "DELETE" })}
        onDone={() => {
          stick.current = false;
          setMessages((all) => all?.filter((m) => m.id !== removing?.id) ?? null);
          setRemoving(null);
          void loadPinned();
        }}
      />
    </div>
  );
}
