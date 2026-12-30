"use client";

import Link from "next/link";
import { useState } from "react";
import { Async, SearchField } from "@/components/app/page";
import { RichText } from "@/components/app/rich-text";
import { Button } from "@/components/ui/button";
import { courseHref, hasVoice } from "@/lib/app/notes";
import type { Area } from "@/lib/app/routes";
import type { WordResult } from "@/lib/app/study";
import { useApi } from "@/lib/app/use-api";
import { AccentPicker, SpeakButton } from "./speak-button";

/** A dictionary: any word, what it means and how it sounds. */
export function WordSearch({ area, subject, cls }: { area: Area; subject: string; cls: number }) {
  const [typed, setTyped] = useState("");
  const [word, setWord] = useState("");
  const result = useApi<WordResult>(word ? `/study/words/${encodeURIComponent(word)}?subject=${subject}&class=${cls}` : null);
  const look = (w: string) => {
    setTyped(w);
    setWord(w.trim());
  };
  return (
    <div className="space-y-4">
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          look(typed);
        }}
      >
        <SearchField label="Type a word" value={typed} onChange={(e) => (e.target.value.trim() ? setTyped(e.target.value) : look(""))} maxLength={60} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        <Button type="submit" className="h-11 rounded-full px-4 font-semibold" disabled={!typed.trim()}>Find</Button>
      </form>
      <AccentPicker />
      {word && (
        <div aria-live="polite">
          <Async of={result} rows={1}>{(r) => <Meaning result={r} area={area} onLook={look} />}</Async>
        </div>
      )}
    </div>
  );
}

function Meaning({ result: r, area, onLook }: { result: WordResult; area: Area; onLook: (word: string) => void }) {
  if (!r.lessons.length && !r.kinds.length)
    return (
      <div className="space-y-2">
        <p>We couldn&apos;t find <span className="font-semibold">{r.word}</span>. {r.suggestions.length ? "Did you mean one of these?" : "Check the spelling and try again."}</p>
        <div className="flex flex-wrap gap-2">
          {r.suggestions.map((s) => <Button key={s} variant="outline" className="h-9 rounded-full px-3.5" onClick={() => onLook(s)}>{s}</Button>)}
        </div>
      </div>
    );
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1">
        <h3 className="font-display text-2xl font-semibold break-words">{r.word}</h3>
        {hasVoice(r.lessons[0]?.subject) && <SpeakButton text={r.word} french={r.lessons[0]?.subject === "french"} />}
      </div>
      {r.lessons.map((l) => (
        <div key={l.meaning} className="space-y-1">
          <p><RichText text={l.meaning} inline /></p>
          <p className="text-sm text-muted-foreground">
            From <Link href={`${courseHref(area, l.subject, l.class)}/${l.lesson}`} className="underline underline-offset-2 hover:text-foreground">{l.lessonTitle}</Link> ({l.subjectName}, {l.className})
          </p>
        </div>
      ))}
      {r.kinds.map((k) => (
        <div key={`${k.kind} ${k.from}`} className="space-y-1.5">
          <p className="text-sm text-muted-foreground"><i>{k.kind}</i>{k.from && <>, from <span className="font-medium text-foreground">{k.from}</span></>}</p>
          <ol className="list-decimal space-y-2 pl-5">
            {k.meanings.map((m) => <li key={m.meaning}>{m.meaning}{m.example && <span className="block text-muted-foreground">&ldquo;{m.example}&rdquo;</span>}</li>)}
          </ol>
        </div>
      ))}
      {r.kinds.length > 0 && <p className="text-xs text-muted-foreground">Dictionary meanings: WordNet, Princeton University</p>}
    </div>
  );
}
