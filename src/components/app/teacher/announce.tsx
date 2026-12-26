"use client";

import { useState } from "react";
import { Check, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Async } from "@/components/app/page";
import { api, errorMessage } from "@/lib/app/client";
import { plural } from "@/lib/app/format";
import type { ClassSummary } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";

const WAYS = ["Post on the class stream", "Notification only"] as const;
const KINDS = ["Announcement", "Homework", "Important"] as const;

/** Tells several classes the same thing at once. */
export function Announce({ onDone }: { onDone: (said: string) => void }) {
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  return (
    <Async of={classes} rows={2}>
      {(all) => (all.length ? <Form classes={all} onDone={onDone} /> : <p>Create a class first. You can announce things to it after that.</p>)}
    </Async>
  );
}

function Form({ classes, onDone }: { classes: ClassSummary[]; onDone: (said: string) => void }) {
  const [ids, setIds] = useState(classes.length === 1 ? [classes[0].id] : []);
  const [way, setWay] = useState<(typeof WAYS)[number]>(WAYS[0]);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("Announcement");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [reached, setReached] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const post = way === WAYS[0];
  const left = ids.filter((id) => !reached.includes(id));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError("");
    const heading = kind === "Announcement" ? title.trim() : [kind, title.trim()].filter(Boolean).join(": ");
    const sent = [...reached];
    try {
      for (const id of left) {
        if (post) await api(`/classrooms/${id}/announcements`, { method: "POST", body: { title: heading || undefined, content: content.trim() } });
        else await api(`/classrooms/${id}/notify`, { method: "POST", body: { message: content.trim() } });
        sent.push(id);
      }
      onDone(`${post ? "Announcement posted" : "Notification sent"} to ${plural(sent.length, "class", "classes")}.`);
    } catch (err) {
      // Classes already reached stay ticked but aren't sent to again.
      setReached(sent);
      setError(errorMessage(err));
      setPending(false);
    }
  };

  return (
    <form className="space-y-5" onSubmit={(e) => void submit(e)}>
      <fieldset>
        <legend className="text-sm font-medium">Classes</legend>
        <div className="mt-1 max-h-56 overflow-y-auto">
          {classes.map((c) => (
            <Check
              key={c.id}
              label={c.name}
              hint={reached.includes(c.id) ? "Sent" : plural(c.studentCount, "student")}
              checked={ids.includes(c.id)}
              onChange={(on) => setIds(on ? [...ids, c.id] : ids.filter((x) => x !== c.id))}
            />
          ))}
        </div>
      </fieldset>
      <Choices
        label="How to send it"
        hint={post ? "Stays on the stream, and students get a notification too." : "A short alert. It isn't kept on the stream."}
        options={WAYS}
        value={way}
        onToggle={setWay}
      />
      {post && (
        <>
          <Choices label="Kind" options={KINDS} value={kind} onToggle={setKind} />
          <TextField label="Title (optional)" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
        </>
      )}
      <TextArea label="Message" required rows={4} maxLength={post ? 2000 : 500} value={content} onChange={(e) => setContent(e.target.value)} />
      {error && <Notice>{error} {reached.length > 0 && `Sent to ${plural(reached.length, "class", "classes")} so far. Send again to reach the rest.`}</Notice>}
      <SubmitButton pending={pending} disabled={!content.trim() || !left.length}>{left.length ? `Send to ${plural(left.length, "class", "classes")}` : "Choose a class"}</SubmitButton>
    </form>
  );
}
