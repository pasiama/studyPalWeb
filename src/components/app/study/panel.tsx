"use client";

import { BookMarked } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { NotesLesson } from "@/lib/app/notes";
import type { Area } from "@/lib/app/routes";
import { MustKnow } from "./must-know";
import { StickyNotes } from "./sticky-notes";
import { WordSearch } from "./word-search";

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3 border-t pt-5 first:border-0 first:pt-0">
    <h2 className="font-display text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

const Tools = ({ lesson: l, area }: { lesson: NotesLesson; area: Area }) => (
  <div className="space-y-6">
    <Part title="Find a word"><WordSearch area={area} subject={l.subject} cls={l.class} /></Part>
    {area === "student" && <Part title="My sticky notes"><StickyNotes lesson={`${l.subject}/${l.class}/${l.id}`} /></Part>}
    <Part title="Must know"><MustKnow lesson={l} /></Part>
  </div>
);

/** Beside the lesson on a wide screen, and behind a button on a smaller one. */
export function StudyPanel(props: { lesson: NotesLesson; area: Area }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside aria-label="Study tools" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border bg-background p-6 [scrollbar-width:none] xl:block print:hidden">
        <Tools {...props} />
      </aside>
      <Button className="fixed right-4 bottom-20 z-20 h-12 rounded-full px-5 font-semibold shadow-lg sm:right-8 lg:bottom-6 xl:hidden print:hidden" onClick={() => setOpen(true)}>
        <BookMarked className="size-5" aria-hidden />Study tools
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="overflow-y-auto p-5 text-base [scrollbar-width:none] data-[side=right]:w-[min(100%,26rem)] data-[side=right]:sm:max-w-none">
          <SheetTitle className="sr-only">Study tools</SheetTitle>
          <Tools {...props} />
        </SheetContent>
      </Sheet>
    </>
  );
}
