"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Confirm } from "@/components/app/confirm";
import { Async } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { editNote, makeId, mergeNotes, newNote, removeNote, retryNote, useNoteEntries, type ShownNote, type StudyNote } from "@/lib/app/study";
import { useApi } from "@/lib/app/use-api";

/** One piece of paper. What is typed saves by itself. The paper stays yellow in the dark theme, as paper does. */
export function StickyNote({ note, lesson, n, autoFocus, blank }: { note: ShownNote; lesson: string; n: number; autoFocus?: boolean; blank?: boolean }) {
  const [asking, setAsking] = useState(false);
  const failed = note.state === "failed";
  return (
    <div className="flex flex-col rounded-sm rounded-br-3xl bg-[#fef08a] text-[#1c1917] shadow-md">
      <textarea
        aria-label={`Note ${n}`}
        value={note.text}
        onChange={(e) => editNote(note.id, lesson, e.target.value, blank)}
        maxLength={5000}
        autoFocus={autoFocus}
        placeholder="Write what you want to remember"
        className="field-sizing-content min-h-28 w-full flex-1 resize-none rounded-sm bg-transparent px-4 pt-4 pb-2 text-base leading-relaxed outline-none placeholder:text-[#57534e] focus-visible:ring-2 focus-visible:ring-[#1c1917]"
      />
      <div className="flex min-h-11 items-center justify-between gap-2 pr-4 pl-4 text-sm">
        <span role="status">
          {failed ? <>{note.error} <button type="button" onClick={() => retryNote(note.id)} className="font-semibold underline underline-offset-2">Save again</button></>
            : note.state === "waiting" || note.state === "saving" ? "Saving"
              : note.text.trim() ? "Saved" : ""}
        </span>
        {!blank && <button
          type="button"
          aria-label={`Remove note ${n}`}
          title="Remove"
          onClick={() => (note.text.trim() ? setAsking(true) : removeNote(note.id, lesson))}
          className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-[#1c1917]"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>}
      </div>
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title="Remove this note?"
        description="You can't get it back."
        action="Remove note"
        run={async () => removeNote(note.id, lesson)}
        onDone={() => setAsking(false)}
      />
    </div>
  );
}

/** The notes a student writes beside one lesson. */
export function StickyNotes({ lesson }: { lesson: string }) {
  const entries = useNoteEntries();
  const saved = useApi<StudyNote[]>(`/study/notes?lesson=${encodeURIComponent(lesson)}`);
  const added = useRef<string | null>(null);
  const [blank, setBlank] = useState(makeId);
  if (entries.some((e) => e.id === blank && e.state === "removed")) setBlank(makeId());
  const add = () => {
    added.current = newNote(lesson);
  };
  return (
    <div className="space-y-4">
      <Async of={saved} rows={1}>
        {(server) => {
          const notes = mergeNotes(server, entries, lesson);
          return (
            <>
              {/* One list, so that the blank paper keeps the cursor when the first letter makes it a note. */}
              {(notes.length ? notes : [{ id: blank, text: "" }]).map((note, i) => <StickyNote key={note.id} note={note} lesson={lesson} n={i + 1} blank={!notes.length} autoFocus={note.id === added.current} />)}
              {notes.length > 0 && <Button variant="outline" className="h-11 w-full rounded-xl font-semibold" onClick={add}><Plus className="size-4" aria-hidden />Add a note</Button>}
            </>
          );
        }}
      </Async>
      <Link href="/student/notes" className="inline-block font-semibold text-brand-ink underline underline-offset-4">See all my notes</Link>
    </div>
  );
}
